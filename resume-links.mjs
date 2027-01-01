export const RESUME_LANGUAGES=Object.freeze(['en','fa','ar','bn','ur','tr','de','fr','es','it','pt','nl','ru','uk','pl','zh-CN','ja','ko','hi','id']);
export function resumeFile(lang){const code=RESUME_LANGUAGES.includes(lang)?lang:'en';return 'resumes/Shahin_Ilderemi_Comprehensive_CV_'+code.toUpperCase()+'.pdf'}
export function syncResumeLinks(lang,root=document){for(const link of root.querySelectorAll('[data-resume-download]')){const path=resumeFile(lang);link.href=path;link.download=path.split('/').at(-1)}}
export function resumeLink(lang,label='Download resume'){const a=document.createElement('a');a.className='button-link';a.textContent=label;a.dataset.resumeDownload='';a.href=resumeFile(lang);a.download=a.href.split('/').at(-1);return a}
