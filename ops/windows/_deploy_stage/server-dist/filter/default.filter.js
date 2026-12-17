"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DefaultErrorFilter = void 0;
const core_1 = require("@midwayjs/core");
const upload_1 = require("@midwayjs/upload");
const error_codes_1 = require("../common/error-codes");
const biz_error_1 = require("../common/biz-error");
const api_response_1 = require("../common/api-response");
let DefaultErrorFilter = class DefaultErrorFilter {
    async catch(err, ctx) {
        if (err instanceof biz_error_1.BizError) {
            ctx.status = err.httpStatus;
            return (0, api_response_1.fail)(err.code, err.message, ctx.requestId || 'req_unknown');
        }
        const anyErr = err;
        // Midway upload 扩展名 / MIME 白名单（须在落到 50001 之前映射）
        if (err instanceof upload_1.MultipartInvalidFilenameError ||
            err instanceof upload_1.MultipartInvalidFileTypeError ||
            anyErr.name === 'MultipartInvalidFilenameError' ||
            anyErr.name === 'MultipartInvalidFileTypeError') {
            ctx.status = 400;
            return (0, api_response_1.fail)(error_codes_1.ErrorCode.FILE_TYPE, error_codes_1.ErrorMessage[error_codes_1.ErrorCode.FILE_TYPE], ctx.requestId || 'req_unknown');
        }
        // 体积超限（raw-body / koa body / Apache 反代）
        if (anyErr.status === 413 ||
            anyErr.name === 'PayloadTooLargeError' ||
            anyErr.type === 'entity.too.large' ||
            /request entity too large|file size|exceeded.*size/i.test(err.message || '')) {
            ctx.status = 400;
            return (0, api_response_1.fail)(error_codes_1.ErrorCode.FILE_SIZE, error_codes_1.ErrorMessage[error_codes_1.ErrorCode.FILE_SIZE], ctx.requestId || 'req_unknown');
        }
        // Midway / Joi 校验
        if (anyErr.name === 'MidwayValidationError' ||
            anyErr.name === 'ValidationError' ||
            anyErr.status === 422) {
            ctx.status = 400;
            return (0, api_response_1.fail)(error_codes_1.ErrorCode.VALIDATION, err.message || error_codes_1.ErrorMessage[error_codes_1.ErrorCode.VALIDATION], ctx.requestId || 'req_unknown');
        }
        ctx.logger.error(err);
        ctx.status = 500;
        return (0, api_response_1.fail)(error_codes_1.ErrorCode.INTERNAL, error_codes_1.ErrorMessage[error_codes_1.ErrorCode.INTERNAL], ctx.requestId || 'req_unknown');
    }
};
exports.DefaultErrorFilter = DefaultErrorFilter;
exports.DefaultErrorFilter = DefaultErrorFilter = __decorate([
    (0, core_1.Catch)()
], DefaultErrorFilter);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZGVmYXVsdC5maWx0ZXIuanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi9zcmMvZmlsdGVyL2RlZmF1bHQuZmlsdGVyLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiI7Ozs7Ozs7OztBQUFBLHlDQUF1QztBQUV2Qyw2Q0FHMEI7QUFDMUIsdURBQWdFO0FBQ2hFLG1EQUErQztBQUMvQyx5REFBOEM7QUFHdkMsSUFBTSxrQkFBa0IsR0FBeEIsTUFBTSxrQkFBa0I7SUFDN0IsS0FBSyxDQUFDLEtBQUssQ0FBQyxHQUFVLEVBQUUsR0FBWTtRQUNsQyxJQUFJLEdBQUcsWUFBWSxvQkFBUSxFQUFFLENBQUM7WUFDNUIsR0FBRyxDQUFDLE1BQU0sR0FBRyxHQUFHLENBQUMsVUFBVSxDQUFDO1lBQzVCLE9BQU8sSUFBQSxtQkFBSSxFQUFDLEdBQUcsQ0FBQyxJQUFJLEVBQUUsR0FBRyxDQUFDLE9BQU8sRUFBRSxHQUFHLENBQUMsU0FBUyxJQUFJLGFBQWEsQ0FBQyxDQUFDO1FBQ3JFLENBQUM7UUFFRCxNQUFNLE1BQU0sR0FBRyxHQUFrRSxDQUFDO1FBRWxGLGdEQUFnRDtRQUNoRCxJQUNFLEdBQUcsWUFBWSxzQ0FBNkI7WUFDNUMsR0FBRyxZQUFZLHNDQUE2QjtZQUM1QyxNQUFNLENBQUMsSUFBSSxLQUFLLCtCQUErQjtZQUMvQyxNQUFNLENBQUMsSUFBSSxLQUFLLCtCQUErQixFQUMvQyxDQUFDO1lBQ0QsR0FBRyxDQUFDLE1BQU0sR0FBRyxHQUFHLENBQUM7WUFDakIsT0FBTyxJQUFBLG1CQUFJLEVBQ1QsdUJBQVMsQ0FBQyxTQUFTLEVBQ25CLDBCQUFZLENBQUMsdUJBQVMsQ0FBQyxTQUFTLENBQUMsRUFDakMsR0FBRyxDQUFDLFNBQVMsSUFBSSxhQUFhLENBQy9CLENBQUM7UUFDSixDQUFDO1FBRUQsd0NBQXdDO1FBQ3hDLElBQ0UsTUFBTSxDQUFDLE1BQU0sS0FBSyxHQUFHO1lBQ3JCLE1BQU0sQ0FBQyxJQUFJLEtBQUssc0JBQXNCO1lBQ3JDLE1BQTRCLENBQUMsSUFBSSxLQUFLLGtCQUFrQjtZQUN6RCxvREFBb0QsQ0FBQyxJQUFJLENBQUMsR0FBRyxDQUFDLE9BQU8sSUFBSSxFQUFFLENBQUMsRUFDNUUsQ0FBQztZQUNELEdBQUcsQ0FBQyxNQUFNLEdBQUcsR0FBRyxDQUFDO1lBQ2pCLE9BQU8sSUFBQSxtQkFBSSxFQUNULHVCQUFTLENBQUMsU0FBUyxFQUNuQiwwQkFBWSxDQUFDLHVCQUFTLENBQUMsU0FBUyxDQUFDLEVBQ2pDLEdBQUcsQ0FBQyxTQUFTLElBQUksYUFBYSxDQUMvQixDQUFDO1FBQ0osQ0FBQztRQUVELGtCQUFrQjtRQUNsQixJQUNFLE1BQU0sQ0FBQyxJQUFJLEtBQUssdUJBQXVCO1lBQ3ZDLE1BQU0sQ0FBQyxJQUFJLEtBQUssaUJBQWlCO1lBQ2pDLE1BQU0sQ0FBQyxNQUFNLEtBQUssR0FBRyxFQUNyQixDQUFDO1lBQ0QsR0FBRyxDQUFDLE1BQU0sR0FBRyxHQUFHLENBQUM7WUFDakIsT0FBTyxJQUFBLG1CQUFJLEVBQ1QsdUJBQVMsQ0FBQyxVQUFVLEVBQ3BCLEdBQUcsQ0FBQyxPQUFPLElBQUksMEJBQVksQ0FBQyx1QkFBUyxDQUFDLFVBQVUsQ0FBQyxFQUNqRCxHQUFHLENBQUMsU0FBUyxJQUFJLGFBQWEsQ0FDL0IsQ0FBQztRQUNKLENBQUM7UUFFRCxHQUFHLENBQUMsTUFBTSxDQUFDLEtBQUssQ0FBQyxHQUFHLENBQUMsQ0FBQztRQUN0QixHQUFHLENBQUMsTUFBTSxHQUFHLEdBQUcsQ0FBQztRQUNqQixPQUFPLElBQUEsbUJBQUksRUFDVCx1QkFBUyxDQUFDLFFBQVEsRUFDbEIsMEJBQVksQ0FBQyx1QkFBUyxDQUFDLFFBQVEsQ0FBQyxFQUNoQyxHQUFHLENBQUMsU0FBUyxJQUFJLGFBQWEsQ0FDL0IsQ0FBQztJQUNKLENBQUM7Q0FDRixDQUFBO0FBN0RZLGdEQUFrQjs2QkFBbEIsa0JBQWtCO0lBRDlCLElBQUEsWUFBSyxHQUFFO0dBQ0ssa0JBQWtCLENBNkQ5QiJ9