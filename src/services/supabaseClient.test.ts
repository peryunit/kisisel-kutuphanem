import { describe, expect, it } from 'vitest';
import { normalizeSupabaseUrl } from './supabaseClient';

describe('supabaseClient', () => {
  it('Supabase URL sonundaki /rest/v1/ veya / eklerini temizler', () => {
    expect(normalizeSupabaseUrl('https://abc.supabase.co/rest/v1/')).toBe('https://abc.supabase.co');
    expect(normalizeSupabaseUrl('https://abc.supabase.co/')).toBe('https://abc.supabase.co');
    expect(normalizeSupabaseUrl('  https://abc.supabase.co  ')).toBe('https://abc.supabase.co');
  });

  it('geçersiz veya boş URL değerlerini reddeder', () => {
    expect(normalizeSupabaseUrl('')).toBeNull();
    expect(normalizeSupabaseUrl('gecersiz-url')).toBeNull();
  });
});
