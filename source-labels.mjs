// Translated provenance labels: no live translation service.
const keys=['GitHub README reviewed','HEXA public portfolio source','Business canvas proposals and code estimates are not independently verified.','{count} stars','{count} star','Updated {name}'];
const rows={
 fa:'README گیت‌هاب بررسی شده است|منبع پورتفولیوی عمومی HEXA|پیشنهادهای بوم کسب‌وکار و برآوردهای آمادگی کد به‌طور مستقل تأیید نشده‌اند.|{count} ستاره|{count} ستاره|به‌روزرسانی: {name}',
 ar:'تمت مراجعة README على GitHub|مصدر محفظة HEXA العامة|لم تُتحقق جهة مستقلة من مقترحات نموذج الأعمال وتقديرات جاهزية الكود.|{count} نجوم|{count} نجمة|آخر تحديث: {name}',
 bn:'GitHub README পর্যালোচনা করা হয়েছে|HEXA-এর প্রকাশ্য পোর্টফোলিও উৎস|ব্যবসায়িক মডেলের প্রস্তাব ও কোডের প্রস্তুতির অনুমান স্বাধীনভাবে যাচাই করা হয়নি।|{count} তারা|{count} তারা|আপডেট: {name}',
 ur:'GitHub README کا جائزہ لیا گیا|HEXA کے عوامی پورٹ فولیو کا ماخذ|کاروباری ماڈل کی تجاویز اور کوڈ کی تیاری کے تخمینوں کی آزادانہ تصدیق نہیں ہوئی۔|{count} ستارے|{count} ستارہ|آخری اپ ڈیٹ: {name}',
 tr:'GitHub README incelendi|HEXA herkese açık portföy kaynağı|İş modeli önerileri ve kod hazırlık tahminleri bağımsız olarak doğrulanmadı.|{count} yıldız|{count} yıldız|Güncellendi: {name}',
 de:'GitHub-README geprüft|Öffentliche HEXA-Portfolioquelle|Geschäftsmodellvorschläge und Einschätzungen der Code-Reife wurden nicht unabhängig überprüft.|{count} Sterne|{count} Stern|Aktualisiert: {name}',
 fr:'README GitHub examiné|Source du portfolio public HEXA|Les propositions de modèle économique et les estimations de maturité du code ne sont pas vérifiées indépendamment.|{count} étoiles|{count} étoile|Mis à jour : {name}',
 es:'README de GitHub revisado|Fuente del portafolio público de HEXA|Las propuestas de modelo de negocio y las estimaciones de madurez del código no se han verificado de forma independiente.|{count} estrellas|{count} estrella|Actualizado: {name}',
 it:'README di GitHub esaminato|Fonte del portfolio pubblico HEXA|Le proposte di modello di business e le stime della maturità del codice non sono verificate in modo indipendente.|{count} stelle|{count} stella|Aggiornato: {name}',
 pt:'README do GitHub analisado|Fonte do portfólio público da HEXA|As propostas de modelo de negócio e as estimativas de maturidade do código não foram verificadas de forma independente.|{count} estrelas|{count} estrela|Atualizado: {name}',
 nl:'GitHub-README beoordeeld|Openbare HEXA-portfoliobron|Voorstellen voor bedrijfsmodellen en schattingen van de codegereedheid zijn niet onafhankelijk geverifieerd.|{count} sterren|{count} ster|Bijgewerkt: {name}',
 ru:'README на GitHub изучен|Источник публичного портфолио HEXA|Предложения бизнес-моделей и оценки готовности кода не проверены независимыми экспертами.|{count} звёзд|{count} звезда|Обновлено: {name}',
 uk:'README на GitHub переглянуто|Джерело публічного портфоліо HEXA|Пропозиції бізнес-моделей та оцінки готовності коду не перевірені незалежною стороною.|{count} зірок|{count} зірка|Оновлено: {name}',
 pl:'README GitHub przejrzany|Źródło publicznego portfolio HEXA|Propozycje modeli biznesowych i szacunki gotowości kodu nie zostały niezależnie zweryfikowane.|{count} gwiazdek|{count} gwiazdka|Zaktualizowano: {name}',
 'zh-CN':'已查阅 GitHub README|HEXA 公开项目组合来源|商业模式提案及代码就绪程度估算未经独立验证。|{count} 颗星|{count} 颗星|更新于：{name}',
 ja:'GitHub README を確認済み|HEXA 公開ポートフォリオの出典|ビジネスモデルの提案とコードの準備状況の推定値は独立した検証を受けていません。|スター {count}|スター {count}|更新：{name}',
 ko:'GitHub README 검토 완료|HEXA 공개 포트폴리오 출처|비즈니스 모델 제안과 코드 준비도 추정치는 독립적으로 검증되지 않았습니다.|별 {count}개|별 {count}개|업데이트: {name}',
 hi:'GitHub README की समीक्षा की गई|HEXA के सार्वजनिक पोर्टफ़ोलियो का स्रोत|व्यवसाय मॉडल के प्रस्ताव और कोड की तैयारी के अनुमान स्वतंत्र रूप से सत्यापित नहीं किए गए हैं।|{count} सितारे|{count} सितारा|अपडेट: {name}',
 id:'README GitHub ditinjau|Sumber portofolio publik HEXA|Usulan model bisnis dan perkiraan kesiapan kode belum diverifikasi secara independen.|{count} bintang|{count} bintang|Diperbarui: {name}'
};
export const sourceLabels=lang=>Object.fromEntries(keys.map((k,i)=>[k,rows[lang]?.split('|')[i]||k]));
