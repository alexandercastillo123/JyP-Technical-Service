import jwt from 'jsonwebtoken';

export interface JwtPayload {
  id: number;
  correo: string;
  rol: string;
  iat: number;
  exp: number;
}

export class JwtService {
  private static readonly SECRET = process.env.JWT_SECRET || 'clave_secreta_segura';
  private static readonly EXPIRES_IN = '7d';

  static sign(payload: { id: number; correo: string; rol: string }): string {
    return jwt.sign(payload, JwtService.SECRET, {
      expiresIn: JwtService.EXPIRES_IN,
    } as jwt.SignOptions);
  }

  static verify(token: string): JwtPayload | null {
    try {
      return jwt.verify(token, JwtService.SECRET) as JwtPayload;
    } catch {
      return null;
    }
  }
}
