export class ApiResponseDto<T> {
  success: boolean;
  data?: T;
  message?: string;
  meta?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };

  constructor(success: boolean, data?: T, message?: string, meta?: any) {
    this.success = success;
    this.data = data;
    this.message = message;
    this.meta = meta;
  }
}
