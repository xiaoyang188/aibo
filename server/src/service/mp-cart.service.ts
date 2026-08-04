import { Provide, Inject } from '@midwayjs/core';
import { RowDataPacket } from 'mysql2';
import { MysqlService } from './mysql.service';
import { UploadService } from './upload.service';
import { BizError } from '../common/biz-error';
import { ErrorCode } from '../common/error-codes';
import { newId } from '../common/crypto';

export type MpCartItemView = {
  id: string;
  name: string;
  categoryName: string;
  monthlyRent: number;
  coverUrl: string;
  qty: number;
  checked: boolean;
};

@Provide()
export class MpCartService {
  @Inject()
  mysqlService: MysqlService;

  @Inject()
  uploadService: UploadService;

  async list(userId: string): Promise<{ list: MpCartItemView[] }> {
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT c.device_id AS id, c.qty, c.checked,
              d.name, d.monthly_rent, d.cover_url, d.cover_key, d.status,
              cat.name AS category_name
       FROM mp_cart_item c
       INNER JOIN device d ON d.id = c.device_id
       LEFT JOIN device_category cat ON cat.id = d.category_id
       WHERE c.user_id = ?
       ORDER BY c.updated_at DESC, c.created_at DESC`,
      [userId]
    );

    // 下架设备从清单剔除
    const offlineIds = rows.filter((r) => Number(r.status) !== 1).map((r) => String(r.id));
    if (offlineIds.length) {
      await this.clearByIds(userId, offlineIds);
    }

    return {
      list: await Promise.all(
        rows
          .filter((r) => Number(r.status) === 1)
          .map((r) => this.toView(r))
      ),
    };
  }

  async add(userId: string, deviceId: string): Promise<MpCartItemView> {
    const device = await this.requireOnSaleDevice(deviceId);
    const existing = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT id, qty FROM mp_cart_item WHERE user_id = ? AND device_id = ? LIMIT 1`,
      [userId, deviceId]
    );

    if (existing.length) {
      const nextQty = Math.min(999, Math.max(1, Number(existing[0].qty) || 1) + 1);
      await this.mysqlService.query(
        `UPDATE mp_cart_item SET qty = ?, checked = 1 WHERE id = ?`,
        [nextQty, existing[0].id]
      );
    } else {
      await this.mysqlService.query(
        `INSERT INTO mp_cart_item (id, user_id, device_id, qty, checked)
         VALUES (?, ?, ?, 1, 1)`,
        [newId('cart'), userId, deviceId]
      );
    }

    const { list } = await this.list(userId);
    const item = list.find((x) => x.id === deviceId);
    if (!item) {
      throw new BizError(ErrorCode.INTERNAL, '加入清单失败');
    }
    // 用最新设备信息返回（list 已含）
    return {
      ...item,
      name: device.name,
      categoryName: device.categoryName,
      monthlyRent: device.monthlyRent,
      coverUrl: device.coverUrl,
    };
  }

  async update(
    userId: string,
    deviceId: string,
    patch: { qty?: number; checked?: boolean }
  ): Promise<MpCartItemView> {
    await this.requireCartRow(userId, deviceId);

    const sets: string[] = [];
    const params: unknown[] = [];

    if (patch.qty != null) {
      const qty = Math.max(1, Math.min(999, Number(patch.qty) || 1));
      sets.push('qty = ?');
      params.push(qty);
    }
    if (patch.checked != null) {
      sets.push('checked = ?');
      params.push(patch.checked ? 1 : 0);
    }
    if (!sets.length) {
      throw new BizError(ErrorCode.VALIDATION, '无有效更新字段');
    }

    params.push(userId, deviceId);
    await this.mysqlService.query(
      `UPDATE mp_cart_item SET ${sets.join(', ')} WHERE user_id = ? AND device_id = ?`,
      params
    );

    const { list } = await this.list(userId);
    const item = list.find((x) => x.id === deviceId);
    if (!item) {
      throw new BizError(ErrorCode.NOT_FOUND, '清单项不存在');
    }
    return item;
  }

  async setAllChecked(userId: string, checked: boolean): Promise<void> {
    await this.mysqlService.query(
      `UPDATE mp_cart_item SET checked = ? WHERE user_id = ?`,
      [checked ? 1 : 0, userId]
    );
  }

  async remove(userId: string, deviceId: string): Promise<void> {
    const result = await this.mysqlService.execute(
      `DELETE FROM mp_cart_item WHERE user_id = ? AND device_id = ?`,
      [userId, deviceId]
    );
    if (!result.affectedRows) {
      throw new BizError(ErrorCode.NOT_FOUND, '清单项不存在');
    }
  }

  async clearByIds(userId: string, deviceIds: string[]): Promise<void> {
    const ids = (deviceIds || []).map((x) => String(x || '').trim()).filter(Boolean);
    if (!ids.length) return;
    const placeholders = ids.map(() => '?').join(',');
    await this.mysqlService.query(
      `DELETE FROM mp_cart_item WHERE user_id = ? AND device_id IN (${placeholders})`,
      [userId, ...ids]
    );
  }

  /** 将本地残留清单合并进服务端（登录后一次性迁移） */
  async merge(
    userId: string,
    items: Array<{ deviceId: string; qty?: number; checked?: boolean }>
  ): Promise<{ list: MpCartItemView[] }> {
    for (const raw of items || []) {
      const deviceId = String(raw?.deviceId || '').trim();
      if (!deviceId) continue;
      try {
        await this.requireOnSaleDevice(deviceId);
      } catch {
        continue;
      }
      const qty = Math.max(1, Math.min(999, Number(raw.qty) || 1));
      const checked = raw.checked === false ? 0 : 1;
      const existing = await this.mysqlService.query<RowDataPacket[]>(
        `SELECT id, qty FROM mp_cart_item WHERE user_id = ? AND device_id = ? LIMIT 1`,
        [userId, deviceId]
      );
      if (existing.length) {
        const nextQty = Math.min(
          999,
          Math.max(Number(existing[0].qty) || 1, qty)
        );
        await this.mysqlService.query(
          `UPDATE mp_cart_item SET qty = ?, checked = ? WHERE id = ?`,
          [nextQty, checked, existing[0].id]
        );
      } else {
        await this.mysqlService.query(
          `INSERT INTO mp_cart_item (id, user_id, device_id, qty, checked)
           VALUES (?, ?, ?, ?, ?)`,
          [newId('cart'), userId, deviceId, qty, checked]
        );
      }
    }
    return this.list(userId);
  }

  private async requireOnSaleDevice(deviceId: string) {
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT d.id, d.name, d.monthly_rent, d.cover_url, d.cover_key, d.status,
              cat.name AS category_name
       FROM device d
       LEFT JOIN device_category cat ON cat.id = d.category_id
       WHERE d.id = ?
       LIMIT 1`,
      [deviceId]
    );
    if (!rows.length || Number(rows[0].status) !== 1) {
      throw new BizError(ErrorCode.NOT_FOUND, '设备不存在或已下架');
    }
    return {
      id: String(rows[0].id),
      name: String(rows[0].name || ''),
      categoryName: String(rows[0].category_name || ''),
      monthlyRent: Number(rows[0].monthly_rent) || 0,
      coverUrl:
        (await this.uploadService.resolveUrl(
          rows[0].cover_key,
          rows[0].cover_url
        )) || '',
    };
  }

  private async requireCartRow(userId: string, deviceId: string) {
    const rows = await this.mysqlService.query<RowDataPacket[]>(
      `SELECT id FROM mp_cart_item WHERE user_id = ? AND device_id = ? LIMIT 1`,
      [userId, deviceId]
    );
    if (!rows.length) {
      throw new BizError(ErrorCode.NOT_FOUND, '清单项不存在');
    }
  }

  private async toView(r: RowDataPacket): Promise<MpCartItemView> {
    return {
      id: String(r.id),
      name: String(r.name || ''),
      categoryName: String(r.category_name || ''),
      monthlyRent: Number(r.monthly_rent) || 0,
      coverUrl:
        (await this.uploadService.resolveUrl(r.cover_key, r.cover_url)) || '',
      qty: Math.max(1, Number(r.qty) || 1),
      checked: Number(r.checked) !== 0,
    };
  }
}
