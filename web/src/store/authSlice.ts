import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { UserDto } from '../types';

interface AuthState {
  user: UserDto | null;
  isAuthenticated: boolean;
}

const storedUser = localStorage.getItem('dp_user');
const initialState: AuthState = {
  user: storedUser ? (JSON.parse(storedUser) as UserDto) : null,
  isAuthenticated: Boolean(localStorage.getItem('dp_access_token')),
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (state, action: PayloadAction<{ user: UserDto; accessToken: string; refreshToken: string }>) => {
      state.user = action.payload.user;
      state.isAuthenticated = true;
      localStorage.setItem('dp_access_token', action.payload.accessToken);
      localStorage.setItem('dp_refresh_token', action.payload.refreshToken);
      localStorage.setItem('dp_user', JSON.stringify(action.payload.user));
    },
    logout: (state) => {
      state.user = null;
      state.isAuthenticated = false;
      localStorage.removeItem('dp_access_token');
      localStorage.removeItem('dp_refresh_token');
      localStorage.removeItem('dp_user');
    },
  },
});

export const { setCredentials, logout } = authSlice.actions;
export default authSlice.reducer;
