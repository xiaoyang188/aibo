"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createRequestId = createRequestId;
exports.ok = ok;
exports.fail = fail;
const crypto_1 = require("crypto");
function createRequestId() {
    return `req_${(0, crypto_1.randomBytes)(8).toString('hex')}`;
}
function ok(data, requestId, msg = 'ok') {
    return { code: 0, msg, data, requestId };
}
function fail(code, msg, requestId) {
    return { code, msg, data: null, requestId };
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYXBpLXJlc3BvbnNlLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vc3JjL2NvbW1vbi9hcGktcmVzcG9uc2UudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7QUFTQSwwQ0FFQztBQUVELGdCQUVDO0FBRUQsb0JBTUM7QUF2QkQsbUNBQXFDO0FBU3JDLFNBQWdCLGVBQWU7SUFDN0IsT0FBTyxPQUFPLElBQUEsb0JBQVcsRUFBQyxDQUFDLENBQUMsQ0FBQyxRQUFRLENBQUMsS0FBSyxDQUFDLEVBQUUsQ0FBQztBQUNqRCxDQUFDO0FBRUQsU0FBZ0IsRUFBRSxDQUFJLElBQU8sRUFBRSxTQUFpQixFQUFFLEdBQUcsR0FBRyxJQUFJO0lBQzFELE9BQU8sRUFBRSxJQUFJLEVBQUUsQ0FBQyxFQUFFLEdBQUcsRUFBRSxJQUFJLEVBQUUsU0FBUyxFQUFFLENBQUM7QUFDM0MsQ0FBQztBQUVELFNBQWdCLElBQUksQ0FDbEIsSUFBWSxFQUNaLEdBQVcsRUFDWCxTQUFpQjtJQUVqQixPQUFPLEVBQUUsSUFBSSxFQUFFLEdBQUcsRUFBRSxJQUFJLEVBQUUsSUFBSSxFQUFFLFNBQVMsRUFBRSxDQUFDO0FBQzlDLENBQUMifQ==