import type { User } from '@/types/auth';

export interface UserRole {
  id: number;
  name: string;
}

export interface CreateUserRequest {
  name: string;
  username: string;
  password: string;
  role: string;
}

export interface UpdateUserRequest {
  name: string;
  username: string;
  active: boolean;
  role: string;
}

export interface UpdateUserPasswordRequest {
  password: string;
}

export type ManagedUser = User;
