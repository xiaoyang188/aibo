"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BizError = void 0;
const error_codes_1 = require("./error-codes");
/** 业务可预期错误，由 DefaultErrorFilter 映射为统一响应 */
class BizError extends Error {
    code;
    httpStatus;
    constructor(code, msg, httpStatus) {
        super(msg || error_codes_1.ErrorMessage[code] || 'error');
        this.name = 'BizError';
        this.code = code;
        this.httpStatus = httpStatus ?? guessHttpStatus(code);
    }
}
exports.BizError = BizError;
function guessHttpStatus(code) {
    if (code === 0)
        return 200;
    if (code >= 40100 && code < 40200)
        return 401;
    if (code >= 40300 && code < 40400)
        return 403;
    if (code >= 40400 && code < 40500)
        return 404;
    if (code >= 50300 && code < 50400)
        return 503;
    if (code >= 40000 && code < 40100)
        return 400;
    return 500;
}
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYml6LWVycm9yLmpzIiwic291cmNlUm9vdCI6IiIsInNvdXJjZXMiOlsiLi4vLi4vc3JjL2NvbW1vbi9iaXotZXJyb3IudHMiXSwibmFtZXMiOltdLCJtYXBwaW5ncyI6Ijs7O0FBQUEsK0NBQTZEO0FBRTdELDJDQUEyQztBQUMzQyxNQUFhLFFBQVMsU0FBUSxLQUFLO0lBQ2pDLElBQUksQ0FBaUI7SUFDckIsVUFBVSxDQUFTO0lBRW5CLFlBQ0UsSUFBb0IsRUFDcEIsR0FBWSxFQUNaLFVBQW1CO1FBRW5CLEtBQUssQ0FBQyxHQUFHLElBQUksMEJBQVksQ0FBQyxJQUFJLENBQUMsSUFBSSxPQUFPLENBQUMsQ0FBQztRQUM1QyxJQUFJLENBQUMsSUFBSSxHQUFHLFVBQVUsQ0FBQztRQUN2QixJQUFJLENBQUMsSUFBSSxHQUFHLElBQUksQ0FBQztRQUNqQixJQUFJLENBQUMsVUFBVSxHQUFHLFVBQVUsSUFBSSxlQUFlLENBQUMsSUFBSSxDQUFDLENBQUM7SUFDeEQsQ0FBQztDQUNGO0FBZEQsNEJBY0M7QUFFRCxTQUFTLGVBQWUsQ0FBQyxJQUFZO0lBQ25DLElBQUksSUFBSSxLQUFLLENBQUM7UUFBRSxPQUFPLEdBQUcsQ0FBQztJQUMzQixJQUFJLElBQUksSUFBSSxLQUFLLElBQUksSUFBSSxHQUFHLEtBQUs7UUFBRSxPQUFPLEdBQUcsQ0FBQztJQUM5QyxJQUFJLElBQUksSUFBSSxLQUFLLElBQUksSUFBSSxHQUFHLEtBQUs7UUFBRSxPQUFPLEdBQUcsQ0FBQztJQUM5QyxJQUFJLElBQUksSUFBSSxLQUFLLElBQUksSUFBSSxHQUFHLEtBQUs7UUFBRSxPQUFPLEdBQUcsQ0FBQztJQUM5QyxJQUFJLElBQUksSUFBSSxLQUFLLElBQUksSUFBSSxHQUFHLEtBQUs7UUFBRSxPQUFPLEdBQUcsQ0FBQztJQUM5QyxJQUFJLElBQUksSUFBSSxLQUFLLElBQUksSUFBSSxHQUFHLEtBQUs7UUFBRSxPQUFPLEdBQUcsQ0FBQztJQUM5QyxPQUFPLEdBQUcsQ0FBQztBQUNiLENBQUMifQ==