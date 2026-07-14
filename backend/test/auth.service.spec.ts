import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from '../src/auth/auth.service';
import { PrismaService } from '../src/config/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UnauthorizedException, ConflictException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

jest.mock('bcrypt');

describe('AuthService', () => {
  let service: AuthService;
  let prismaMock: any;

  beforeEach(async () => {
    prismaMock = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
      },
      refreshToken: {
        findUnique: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
        create: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prismaMock },
        {
          provide: JwtService,
          useValue: {
            sign: jest.fn(() => 'mocked-token'),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string, defaultValue?: string) => defaultValue ?? 'test-value'),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    (bcrypt.compare as jest.Mock).mockReset();
    (bcrypt.hash as jest.Mock).mockReset();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('login', () => {
    it('should login with valid credentials', async () => {
      const user = {
        id: '1',
        email: 'test@test.com',
        passwordHash: 'hashed',
        firstName: 'Test',
        lastName: 'User',
        phone: '1234567890',
        avatarUrl: null,
        isActive: true,
        roles: [{ role: 'MANAGER' }],
      };
      prismaMock.user.findUnique.mockResolvedValue(user);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      prismaMock.refreshToken.create.mockResolvedValue({});

      const result = await service.login({ email: 'test@test.com', password: 'password' });
      expect(result.user.email).toBe('test@test.com');
      expect(result.accessToken).toBe('mocked-token');
    });

    it('should throw UnauthorizedException for invalid email', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);
      await expect(service.login({ email: 'bad@test.com', password: 'password' })).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException for invalid password', async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: '1',
        email: 'test@test.com',
        passwordHash: 'hashed',
        isActive: true,
        roles: [],
      });
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);
      await expect(service.login({ email: 'test@test.com', password: 'wrong' })).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException for deactivated account', async () => {
      prismaMock.user.findUnique.mockResolvedValue({
        id: '1',
        email: 'test@test.com',
        passwordHash: 'hashed',
        isActive: false,
        roles: [],
      });
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      await expect(service.login({ email: 'test@test.com', password: 'password' })).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('register', () => {
    it('should register a new user', async () => {
      prismaMock.user.findUnique.mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-password');
      prismaMock.user.create.mockResolvedValue({
        id: '1',
        email: 'new@test.com',
        firstName: 'New',
        lastName: 'User',
        phone: '1234567890',
        roles: [{ role: 'MANAGER' }],
        isActive: true,
      });
      prismaMock.refreshToken.create.mockResolvedValue({});

      const result = await service.register({
        email: 'new@test.com',
        password: 'password',
        firstName: 'New',
        lastName: 'User',
        phone: '1234567890',
        roles: ['MANAGER'],
      } as any);

      expect(result.user.email).toBe('new@test.com');
    });

    it('should throw ConflictException if email exists', async () => {
      prismaMock.user.findUnique.mockResolvedValue({ id: '1' });
      await expect(
        service.register({
          email: 'existing@test.com',
          password: 'password',
          firstName: 'Existing',
          lastName: 'User',
          roles: [],
        } as any),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('refreshToken', () => {
    it('should refresh a valid token', async () => {
      prismaMock.refreshToken.findUnique.mockResolvedValue({
        id: 'rt1',
        token: 'valid-refresh',
        isRevoked: false,
        expiresAt: new Date(Date.now() + 10000),
        user: {
          id: '1',
          email: 'test@test.com',
          roles: [{ role: 'MANAGER' }],
          isActive: true,
        },
      });
      prismaMock.refreshToken.update.mockResolvedValue({});
      prismaMock.refreshToken.create.mockResolvedValue({});

      const result = await service.refreshToken('valid-refresh');
      expect(result.accessToken).toBe('mocked-token');
    });

    it('should throw UnauthorizedException for revoked token', async () => {
      prismaMock.refreshToken.findUnique.mockResolvedValue({
        id: 'rt1',
        token: 'revoked',
        isRevoked: true,
        expiresAt: new Date(Date.now() + 10000),
        user: { id: '1', email: 'test@test.com', roles: [], isActive: true },
      });
      await expect(service.refreshToken('revoked')).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException for expired token', async () => {
      prismaMock.refreshToken.findUnique.mockResolvedValue({
        id: 'rt1',
        token: 'expired',
        isRevoked: false,
        expiresAt: new Date(Date.now() - 10000),
        user: { id: '1', email: 'test@test.com', roles: [], isActive: true },
      });
      await expect(service.refreshToken('expired')).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('logout', () => {
    it('should revoke all refresh tokens for user', async () => {
      prismaMock.refreshToken.updateMany.mockResolvedValue({ count: 2 });
      await service.logout('user1');
      expect(prismaMock.refreshToken.updateMany).toHaveBeenCalledWith({
        where: { userId: 'user1', isRevoked: false },
        data: { isRevoked: true },
      });
    });
  });

  describe('validateUser', () => {
    it('should return user by id', async () => {
      const user = { id: '1', email: 'test@test.com' };
      prismaMock.user.findUnique.mockResolvedValue(user);
      const result = await service.validateUser('1');
      expect(result).toEqual(user);
    });
  });
});
