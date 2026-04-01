import {
  Controller, Get, Post, Body, Param, Patch, Delete,
  UseGuards, HttpCode, HttpStatus,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Policy, PolicyDocument } from '../../database/schemas/policy.schema';
import { CreatePolicyDto } from './dto/create-policy.dto';
import { CurrentUser } from '../../common/decorators';
import { User } from '../../database/entities/user.entity';
import { ForbiddenException } from '@nestjs/common';

/**
 * ABAC Policy management — only super admins can manage policies.
 */
@Controller('abac/policies')
@UseGuards(JwtAuthGuard)
export class AbacController {
  constructor(
    @InjectModel(Policy.name) private readonly policyModel: Model<PolicyDocument>,
  ) {}

  private assertSuperAdmin(user: User) {
    if (!user.is_super_admin) {
      throw new ForbiddenException('Only super admins can manage ABAC policies');
    }
  }

  @Get()
  findAll(@CurrentUser() user: User) {
    this.assertSuperAdmin(user);
    return this.policyModel.find().lean().exec();
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: User) {
    this.assertSuperAdmin(user);
    return this.policyModel.findById(id).lean().exec();
  }

  @Post()
  create(@Body() dto: CreatePolicyDto, @CurrentUser() user: User) {
    this.assertSuperAdmin(user);
    return this.policyModel.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: Partial<CreatePolicyDto>,
    @CurrentUser() user: User,
  ) {
    this.assertSuperAdmin(user);
    return this.policyModel
      .findByIdAndUpdate(id, { $set: dto }, { new: true })
      .lean()
      .exec();
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string, @CurrentUser() user: User) {
    this.assertSuperAdmin(user);
    await this.policyModel.findByIdAndDelete(id).exec();
  }
}
