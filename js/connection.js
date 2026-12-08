// 브라우저 공개 설정. 공개 사이트에서는 온라인, 로컬 미리보기에서는 로컬 모드로 시작한다.
export const CONNECTION = Object.freeze({
  projectUrl: 'https://ylwfsvnampjemrucqfzi.supabase.co',
  publishableKey: 'sb_publishable_EGNTfL_RHyVoUt-bYaxOrQ_hwqB7Opu',
  preferOnline: globalThis.location?.origin === 'https://dryangban.github.io',
});
