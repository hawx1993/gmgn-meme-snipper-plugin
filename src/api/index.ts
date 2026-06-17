// 数据 - 土狗token详情
import { http } from './http';
import { paths } from './paths';
import { TokenInfoResp } from './types';

export const getMoonxTokenInfoApi = (params: { network: string; tokenAddress: string }) => {
    return http.get<TokenInfoResp>(paths['new_token_info'], { params });
  };