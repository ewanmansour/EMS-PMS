import { generateAccessToken, generateRefreshToken, verifyAccessToken, verifyRefreshToken, TokenPayload } from '../jwt';

describe('JWT Utilities Tests', () => {
  const mockPayload: TokenPayload = {
    userId: 'user-uuid-1234',
    email: 'test@company.com',
    role: 'Employee',
    permissions: ['read:attendance', 'write:leaves'],
  };

  it('should sign and verify access token correctly', () => {
    const token = generateAccessToken(mockPayload);
    expect(token).toBeDefined();
    expect(typeof token).toBe('string');

    const decoded = verifyAccessToken(token);
    expect(decoded.userId).toBe(mockPayload.userId);
    expect(decoded.email).toBe(mockPayload.email);
    expect(decoded.role).toBe(mockPayload.role);
    expect(decoded.permissions).toEqual(mockPayload.permissions);
  });

  it('should sign and verify refresh token correctly', () => {
    const token = generateRefreshToken(mockPayload);
    expect(token).toBeDefined();
    expect(typeof token).toBe('string');

    const decoded = verifyRefreshToken(token);
    expect(decoded.userId).toBe(mockPayload.userId);
    expect(decoded.email).toBe(mockPayload.email);
    expect(decoded.role).toBe(mockPayload.role);
  });

  it('should throw error on invalid token verification', () => {
    expect(() => {
      verifyAccessToken('invalid.token.string');
    }).toThrow();
  });
});
