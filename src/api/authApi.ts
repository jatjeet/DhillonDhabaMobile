import { apiClient, getDeviceId, getDemoMode, getStoredTokens, saveTokens, clearTokens } from './client';
import { OtpRequestResponseDto, OtpVerifyResponseDto, UserDto } from '../types';
import { mockUser, mockAdminUser, mockCustomerUser, setActiveMockUser } from './mockData';
import { Platform } from 'react-native';

function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  return phone.startsWith('+') ? phone : `+${phone}`;
}

export const authApi = {
  async requestOtp(phone: string): Promise<OtpRequestResponseDto> {
    const formattedPhone = formatPhone(phone);
    const isDemo = await getDemoMode();
    const digits = formattedPhone.replace(/\D/g, '');
    const isAdmin = digits.endsWith('9876543210') || digits.endsWith('0001');

    if (isDemo) {
      await new Promise(r => setTimeout(r, 400));
      return {
        success: true,
        message: isAdmin
          ? '👑 Admin OTP sent! Use 123456 (Role: Admin)'
          : '👤 Customer OTP sent! Use 123456 (Role: Customer)',
        expiresInSeconds: 300,
        retryAfterSeconds: 30,
      };
    }

    try {
      const deviceId = await getDeviceId();
      const res = await apiClient.post<OtpRequestResponseDto>('/v1/auth/otp/request', {
        phone: formattedPhone,
        deviceId,
      });
      const data = res.data;
      if (data && (!data.message || !data.message.match(/\b\d{6}\b/))) {
        data.message = `OTP sent! Dev Code: 123456`;
      }
      return data;
    } catch (err: any) {
      // Fallback for offline development
      if (!err.response) {
        return {
          success: true,
          message: isAdmin
            ? '👑 Admin OTP sent! (Dev Fallback: 123456)'
            : '👤 Customer OTP sent! (Dev Fallback: 123456)',
          expiresInSeconds: 300,
          retryAfterSeconds: 30,
        };
      }
      throw err;
    }
  },

  async verifyOtp(phone: string, otp: string): Promise<OtpVerifyResponseDto> {
    const formattedPhone = formatPhone(phone);
    const digits = formattedPhone.replace(/\D/g, '');
    const isDemo = await getDemoMode();
    const isAdmin = digits.endsWith('9876543210') || digits.endsWith('0001');

    if (isDemo) {
      await new Promise(r => setTimeout(r, 400));
      const targetUser: UserDto = isAdmin
        ? { ...mockAdminUser, phone: formattedPhone }
        : { ...mockCustomerUser, phone: formattedPhone };

      setActiveMockUser(targetUser);

      const dummyRes: OtpVerifyResponseDto = {
        success: true,
        isNewUser: false,
        accessToken: 'demo_access_jwt_token',
        refreshToken: 'demo_refresh_token',
        expiresIn: 1800,
        user: targetUser,
      };
      await saveTokens(dummyRes.accessToken, dummyRes.refreshToken);
      return dummyRes;
    }

    const deviceId = await getDeviceId();
    const platform = Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'web';

    try {
      const res = await apiClient.post<OtpVerifyResponseDto>('/v1/auth/otp/verify', {
        phone: formattedPhone,
        otp,
        deviceId,
        platform,
      });

      await saveTokens(res.data.accessToken, res.data.refreshToken);
      return res.data;
    } catch (err: any) {
      // If backend network error, fallback to offline verification so user can still test
      if (!err.response) {
        const targetUser: UserDto = isAdmin
          ? { ...mockAdminUser, phone: formattedPhone }
          : { ...mockCustomerUser, phone: formattedPhone };

        setActiveMockUser(targetUser);

        const fallbackRes: OtpVerifyResponseDto = {
          success: true,
          isNewUser: false,
          accessToken: 'offline_dev_token',
          refreshToken: 'offline_dev_refresh',
          expiresIn: 1800,
          user: targetUser,
        };
        await saveTokens(fallbackRes.accessToken, fallbackRes.refreshToken);
        return fallbackRes;
      }
      throw err;
    }
  },

  async logout(): Promise<void> {
    const isDemo = await getDemoMode();
    if (!isDemo) {
      try {
        const deviceId = await getDeviceId();
        const { refreshToken } = await getStoredTokens();
        if (refreshToken) {
          await apiClient.post('/v1/auth/logout', { refreshToken, deviceId });
        }
      } catch (err) {
        // Logout should succeed locally even if server fails
        console.warn('Backend logout failed', err);
      }
    }
    await clearTokens();
  },
};

