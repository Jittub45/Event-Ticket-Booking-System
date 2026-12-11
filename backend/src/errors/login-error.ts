export class LoginError extends Error {
  constructor(
    message: string,
    public readonly statusCode: 400 | 401,
  ) {
    super(message);
  }
}
