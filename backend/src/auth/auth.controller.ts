import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
  Put,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { ChangePasswordDto, LoginDto, RegisterDto } from './dto/auth.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@ApiTags('Auth')
@Controller('api/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@Req() req: any) {
    return this.authService.getMe(req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Patch('profile')
  updateProfile(@Req() req: any, @Body() data: any) {
    return this.authService.updateProfile(req.user.id, data);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('logout')
  logout(@Req() req: any) {
    return this.authService.logout(req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('change-password')
  changePassword(@Req() req: any, @Body() dto: ChangePasswordDto) {
    return this.authService.changePassword(req.user.id, dto);
  }
}

@ApiTags('Users Profile')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/users')
export class UsersController {
  constructor(private readonly authService: AuthService) {}

  @Get('profile')
  async getProfile(@Req() req: any) {
    const user = await this.authService.getMe(req.user.id);
    return { user };
  }

  @Put('profile')
  async putProfile(@Req() req: any, @Body() data: any) {
    const user = await this.authService.updateProfile(req.user.id, data);
    return { user };
  }

  @Patch('profile')
  async patchProfile(@Req() req: any, @Body() data: any) {
    const user = await this.authService.updateProfile(req.user.id, data);
    return { user };
  }

  @Post('profile-picture')
  @UseInterceptors(FileInterceptor('profilePicture', { storage: memoryStorage() }))
  async uploadProfilePicture(
    @Req() req: any,
    @UploadedFile() file: Express.Multer.File,
  ) {
    const user = await this.authService.updateProfilePicture(req.user.id, file);
    return {
      profile_picture: user.profilePicture,
      profilePicture: user.profilePicture,
      user,
    };
  }
}
