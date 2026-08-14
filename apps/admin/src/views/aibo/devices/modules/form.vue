<script lang="ts" setup>
import type { UploadFile } from 'ant-design-vue';

import type { DeviceGalleryItem, DeviceItem, DeviceVideo } from '#/api';

import { computed, ref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { createDevice, fetchDevice, updateDevice } from '#/api';

import { useFormSchema } from '../data';
import { DrawerBody, DrawerSection } from '../../modules/drawer';
import { VIDEO_POSTER_FALLBACK } from '#/utils/video-poster';

const emit = defineEmits<{ success: [] }>();

const formData = ref<DeviceItem>();
const getTitle = computed(() =>
  formData.value?.id ? '编辑设备' : '新增设备',
);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
  },
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1',
});

function isVideoFile(file: UploadFile) {
  const name = file.name || '';
  const type = file.type || '';
  return (
    type.startsWith('video/') ||
    /\.(mp4|webm|ogg|ogv|mov|m4v)$/i.test(name)
  );
}

function buildCoverFileList(row?: DeviceItem | null): UploadFile[] {
  if (!row?.coverUrl) return [];
  return [
    {
      uid: 'cover',
      name: 'cover',
      status: 'done',
      url: row.coverUrl,
      thumbUrl: row.coverUrl,
      response: { key: row.coverKey, url: row.coverUrl },
    },
  ];
}

function buildAlbumFileList(row?: DeviceItem | null): UploadFile[] {
  const images = (row?.gallery || []).filter((item) => item.type !== 'video');
  return images.map((item, index) => ({
    uid: `album-${index}`,
    name: 'image',
    status: 'done' as const,
    url: item.url,
    thumbUrl: item.url,
    type: 'image/jpeg',
    response: {
      key: item.key,
      url: item.url,
      type: 'image',
    },
  }));
}

function buildVideoFileList(row?: DeviceItem | null): UploadFile[] {
  const video = row?.video;
  if (!video?.url) return [];
  return [
    {
      uid: 'video',
      name: 'video.mp4',
      status: 'done',
      url: video.url,
      thumbUrl: video.posterUrl || VIDEO_POSTER_FALLBACK,
      type: 'video/mp4',
      response: {
        key: video.key,
        url: video.url,
        type: 'video',
        posterKey: video.posterKey,
        posterUrl: video.posterUrl,
      },
    },
  ];
}

function pickCover(fileList?: UploadFile[]) {
  const file = fileList?.[0];
  if (!file || (file.status && file.status !== 'done')) {
    return null;
  }
  const response = (file.response || {}) as { key?: string; url?: string };
  const url = response.url || file.url;
  if (!url) return null;
  return {
    coverKey: response.key || null,
    coverUrl: url,
  };
}

function pickAlbum(fileList?: UploadFile[]): DeviceGalleryItem[] {
  const gallery: DeviceGalleryItem[] = [];
  for (const file of fileList || []) {
    if (file.status && file.status !== 'done') continue;
    const response = (file.response || {}) as { key?: string; url?: string };
    const url = response.url || file.url;
    if (!url) continue;
    gallery.push({
      type: 'image',
      key: response.key || null,
      url,
      posterKey: null,
      posterUrl: null,
    });
  }
  return gallery;
}

function pickVideo(fileList?: UploadFile[]): DeviceVideo | null {
  const file = fileList?.[0];
  if (!file || (file.status && file.status !== 'done')) {
    return null;
  }
  const response = (file.response || {}) as {
    key?: string;
    url?: string;
    type?: string;
    posterKey?: string | null;
    posterUrl?: string | null;
  };
  const url = response.url || file.url;
  if (!url || (response.type !== 'video' && !isVideoFile(file))) {
    return null;
  }
  return {
    key: response.key || null,
    url,
    posterKey: response.posterKey || null,
    posterUrl: response.posterUrl || null,
  };
}

const [Drawer, drawerApi] = useVbenDrawer({
  resizable: true,
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) return;

    const values = await formApi.getValues();
    const cover = pickCover(values.coverFileList as UploadFile[]);
    const gallery = pickAlbum(values.albumFileList as UploadFile[]);
    const video = pickVideo(values.videoFileList as UploadFile[]);

    if (!cover?.coverUrl) {
      message.warning('请上传设备主图');
      return;
    }
    if (!gallery.length) {
      message.warning('请至少上传一张设备图册');
      return;
    }
    if (gallery.length > 9) {
      message.warning('设备图册最多上传 9 张');
      return;
    }

    drawerApi.lock();
    try {
      const payload = {
        name: String(values.name || '').trim(),
        categoryId: String(values.categoryId || ''),
        monthlyRent: Number(values.monthlyRent) || 0,
        status: values.status === 0 ? 0 : 1,
        regions: values.region ? [String(values.region)] : [],
        coverKey: cover.coverKey,
        coverUrl: cover.coverUrl,
        gallery,
        video,
        detailHtml: (values.detailHtml as string) || null,
      };

      if (formData.value?.id) {
        await updateDevice(formData.value.id, payload);
        message.success('设备已更新');
      } else {
        await createDevice(payload);
        message.success('设备已创建');
      }

      await drawerApi.close();
      emit('success');
    } finally {
      drawerApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      formApi.resetForm();
      return;
    }

    const data = drawerApi.getData<DeviceItem>();
    if (!data?.id) {
      formData.value = undefined;
      const defaultRegion = await fetchDefaultDeviceRegion();
      await formApi.setValues({
        status: 1,
        region: defaultRegion,
        monthlyRent: 0,
        coverFileList: [],
        albumFileList: [],
        videoFileList: [],
      });
      return;
    }

    drawerApi.lock();
    try {
      const detail = await fetchDevice(data.id);
      formData.value = detail;
      await formApi.setValues({
        name: detail.name,
        categoryId: detail.categoryId,
        monthlyRent: detail.monthlyRent,
        status: detail.status,
        region: (detail.regions && detail.regions[0]) || '',
        detailHtml: detail.detailHtml || '',
        coverFileList: buildCoverFileList(detail),
        albumFileList: buildAlbumFileList(detail),
        videoFileList: buildVideoFileList(detail),
      });
    } finally {
      drawerApi.unlock();
    }
  },
});
</script>

<template>
  <Drawer :title="getTitle" resizable>
    <DrawerBody>
      <DrawerSection title="基本信息">
        <Form />
      </DrawerSection>
    </DrawerBody>
  </Drawer>
</template>
