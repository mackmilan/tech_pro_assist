import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @IsEmail({}, { message: 'Enter a valid email address' })
  email: string;

  @IsNotEmpty({ message: 'Enter a password' })
  @IsString()
  password: string;
}

export class RegisterDto {
  @IsNotEmpty({ message: 'Enter a name' })
  @IsString()
  name: string;

  @IsEmail({}, { message: 'Enter a valid email address' })
  email: string;

  @IsNotEmpty({ message: 'Enter a password' })
  @MinLength(6, { message: 'Password must be at least 6 characters long' })
  password: string;
}
