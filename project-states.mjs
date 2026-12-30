// Development status and repository count labels.
const keys=['Prototype','Beta','MVP','Documented','Limited','README available','Archived','{count} forks','{count} fork'];
const rows={
 fa:'نمونه اولیه|نسخه آزمایشی (بتا)|MVP|مستندسازی‌شده|محدود|README در دسترس است|بایگانی‌شده|{count} فورک|{count} فورک',
 ar:'نموذج أولي|نسخة تجريبية|MVP|موثق|محدود|README متاح|مؤرشف|{count} نسخ متفرعة|{count} نسخة متفرعة',
 bn:'প্রোটোটাইপ|বিটা সংস্করণ|MVP|নথিভুক্ত|সীমিত|README উপলব্ধ|আর্কাইভ করা|{count} ফর্ক|{count} ফর্ক',
 ur:'ابتدائی نمونہ|بیٹا ورژن|MVP|دستاویزی|محدود|README دستیاب ہے|محفوظ شدہ|{count} فورک|{count} فورک',
 tr:'Prototip|Beta sürümü|MVP|Belgelenmiş|Sınırlı|README mevcut|Arşivlenmiş|{count} fork|{count} fork',
 de:'Prototyp|Beta-Version|MVP|Dokumentiert|Eingeschränkt|README verfügbar|Archiviert|{count} Forks|{count} Fork',
 fr:'Prototype|Version bêta|MVP|Documenté|Limité|README disponible|Archivé|{count} forks|{count} fork',
 es:'Prototipo|Versión beta|MVP|Documentado|Limitado|README disponible|Archivado|{count} forks|{count} fork',
 it:'Prototipo|Versione beta|MVP|Documentato|Limitato|README disponibile|Archiviato|{count} fork|{count} fork',
 pt:'Protótipo|Versão beta|MVP|Documentado|Limitado|README disponível|Arquivado|{count} forks|{count} fork',
 nl:'Prototype|Bètaversie|MVP|Gedocumenteerd|Beperkt|README beschikbaar|Gearchiveerd|{count} forks|{count} fork',
 ru:'Прототип|Бета-версия|MVP|Документировано|Ограничено|README доступен|В архиве|{count} форков|{count} форк',
 uk:'Прототип|Бета-версія|MVP|Задокументовано|Обмежено|README доступний|Архівовано|{count} форків|{count} форк',
 pl:'Prototyp|Wersja beta|MVP|Udokumentowano|Ograniczone|README dostępny|Zarchiwizowano|{count} forków|{count} fork',
 'zh-CN':'原型|测试版（Beta）|MVP|已编写文档|有限|README 可用|已归档|{count} 个派生仓库|{count} 个派生仓库',
 ja:'プロトタイプ|ベータ版|MVP|文書化済み|限定的|README あり|アーカイブ済み|フォーク {count} 件|フォーク {count} 件',
 ko:'프로토타입|베타 버전|MVP|문서화됨|제한적|README 제공|보관됨|포크 {count}개|포크 {count}개',
 hi:'प्रोटोटाइप|बीटा संस्करण|MVP|दस्तावेज़ उपलब्ध|सीमित|README उपलब्ध|संग्रहीत|{count} फ़ोर्क|{count} फ़ोर्क',
 id:'Prototipe|Versi beta|MVP|Terdokumentasi|Terbatas|README tersedia|Diarsipkan|{count} fork|{count} fork'
};
export const projectStates=lang=>Object.fromEntries(keys.map((k,i)=>[k,rows[lang]?.split('|')[i]||k]));
