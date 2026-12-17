"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotFoundFilter = void 0;
const core_1 = require("@midwayjs/core");
const error_codes_1 = require("../common/error-codes");
const api_response_1 = require("../common/api-response");
let NotFoundFilter = class NotFoundFilter {
    async catch(_err, ctx) {
        ctx.status = 404;
        return (0, api_response_1.fail)(error_codes_1.ErrorCode.NOT_FOUND, '资源不存在', ctx.requestId || 'req_unknown');
    }
};
exports.NotFoundFilter = NotFoundFilter;
exports.NotFoundFilter = NotFoundFilter = __decorate([
    (0, core_1.Catch)(core_1.httpError.NotFoundError)
], NotFoundFilter);
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoibm90Zm91bmQuZmlsdGVyLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vc3JjL2ZpbHRlci9ub3Rmb3VuZC5maWx0ZXIudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7O0FBQUEseUNBQWtEO0FBRWxELHVEQUFrRDtBQUNsRCx5REFBOEM7QUFHdkMsSUFBTSxjQUFjLEdBQXBCLE1BQU0sY0FBYztJQUN6QixLQUFLLENBQUMsS0FBSyxDQUFDLElBQVcsRUFBRSxHQUFZO1FBQ25DLEdBQUcsQ0FBQyxNQUFNLEdBQUcsR0FBRyxDQUFDO1FBQ2pCLE9BQU8sSUFBQSxtQkFBSSxFQUFDLHVCQUFTLENBQUMsU0FBUyxFQUFFLE9BQU8sRUFBRSxHQUFHLENBQUMsU0FBUyxJQUFJLGFBQWEsQ0FBQyxDQUFDO0lBQzVFLENBQUM7Q0FDRixDQUFBO0FBTFksd0NBQWM7eUJBQWQsY0FBYztJQUQxQixJQUFBLFlBQUssRUFBQyxnQkFBUyxDQUFDLGFBQWEsQ0FBQztHQUNsQixjQUFjLENBSzFCIn0=