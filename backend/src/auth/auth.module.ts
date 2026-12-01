import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { User } from '../database/entities/user.entity';
import { Class } from '../database/entities/class.entity';
import { AuthService } from './auth.service';
import { AuthController, UsersController } from './auth.controller';
import { JwtStrategy, getJwtSecret } from './jwt.strategy';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Class]),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      useFactory: () => ({
        secret: getJwtSecret(),
        signOptions: { expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as any },
      }),
    }),
  ],
  controllers: [AuthController, UsersController],
  providers: [AuthService, JwtStrategy],
  exports: [AuthService, JwtModule, PassportModule],
})
export class AuthModule {}
