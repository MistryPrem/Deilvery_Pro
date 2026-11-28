import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { UserDto } from '../types';

interface AuthState {
  user: UserDto | null;
  isAuthenticated: boolean;
}

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<UserDto>) => {
      state.user = action.payload;
      state.isAuthenticated = true;
    },
    signOut: (state) => {
      state.user = null;
      state.isAuthenticated = false;
    },
  },
});

export const { setUser, signOut } = authSlice.actions;
export default authSlice.reducer;
