// The tier vocabulary, committed as a file so the generator needs no previous table.
export const BOYCOTT_TIERS = {
  "not-ruled": {
    "ar": "مش عارف: الشركة بتشتغل في مصر ومفيش دليل كافي لتصنيفها، وده مش حكم بعدم المقاطعة.",
    "en": "Not ruled: the brand trades in Egypt and the evidence does not settle a classification, and this is not a clearance.",
    "kind": "unknown",
    "tone": "neutral"
  },
  "owner-ruling": {
    "ar": "مقاطعة وفق التصنيف المعتمد",
    "en": "Boycotted under the adopted classification",
    "kind": "boycott",
    "tone": "boycott"
  },
  "parent-company-rule": {
    "ar": "مقاطعة وفق قاعدة الشركة الأم: العلامة تابعة لشركة أم مقاطعة",
    "en": "Boycotted under the parent-company rule: the brand belongs to a boycotted parent",
    "kind": "boycott",
    "tone": "boycott"
  },
  "us-parent-rule": {
    "ar": "شركة أمريكية أو مملوكة لشركة أمريكية ، مقاطعة وفق قاعدة التصنيف المعتمدة (الأمريكي أو الإسرائيلي = مقاطعة)",
    "en": "American company or owned by an American parent, boycotted under the adopted classification rule",
    "kind": "boycott",
    "tone": "boycott"
  },
  "albadeel-boycott-list": {
    "ar": "مدرجة كمقاطعة في دليل البدائل (albadeel.org)",
    "en": "Listed as boycotted in the albadeel.org alternatives guide",
    "kind": "boycott",
    "tone": "boycott"
  },
  "community-boycott-list": {
    "ar": "مدرجة كمقاطعة في قوائم مجتمعية أو تقارير منظمات، مش هدف أولوية رسمي لـ BDS",
    "en": "Listed as boycotted on community lists or NGO reports; not an official BDS priority target",
    "kind": "boycott",
    "tone": "boycott"
  },
  "egypt-boycott-americana": {
    "ar": "مقاطعة موثقة في مصر لمشغّل الامتياز أمريكانا (الجزيرة نت)",
    "en": "Documented boycott in Egypt of the franchise operator Americana (Al Jazeera)",
    "kind": "boycott",
    "tone": "boycott"
  },
  "egypt-local-verified": {
    "ar": "شركة مصرية مملوكة لمصريين، ومش مدرجة في المراجع اللي بنعتمد عليها",
    "en": "Egyptian-owned company, not listed in the references we rely on",
    "kind": "clear",
    "tone": "clear"
  },
  "not-boycotted-verified": {
    "ar": "ملكية غير أمريكية ومش مرتبطة بالاحتلال، ومش مدرجة في دليل BDS ولا قوائم الصحف المصرية اللي بنعتمد عليها",
    "en": "Non-American ownership with no link to the occupation; not in the BDS guide or the Egyptian press lists we rely on",
    "kind": "clear",
    "tone": "clear"
  },
  "brand-identity": {
    "ar": "مصدر للتعريف بالشركة أو العلامة فقط؛ مش حكم مقاطعة",
    "en": "Company or brand identity source only; not a campaign verdict",
    "kind": "identity",
    "tone": "unknown"
  },
  "bds-priority": {
    "ar": "على قائمة BDS ذات الأولوية",
    "en": "On the BDS priority list",
    "kind": "primary",
    "tone": "boycott"
  },
  "bds-grassroots": {
    "ar": "ضمن حملات شعبية تدعمها BDS",
    "en": "Grassroots campaign supported by BDS",
    "kind": "primary",
    "tone": "boycott"
  },
  "bds-pressure": {
    "ar": "ضمن أهداف ضغط BDS",
    "en": "BDS pressure target; BDS calls for pressure, including boycotts where reasonable alternatives exist",
    "kind": "primary",
    "tone": "pressure"
  },
  "egypt-press-documented": {
    "ar": "ذكرها تقرير صحفي عن أثر المقاطعة في مصر (2025-09-07)",
    "en": "Named in a press report on the boycott in Egypt (2025-09-07)",
    "kind": "press",
    "publishedAt": "2025-09-07",
    "tone": "unknown"
  },
  "egypt-press-reported-list": {
    "ar": "ظهرت في قوائم متداولة نقلتها صحيفة (2023-11-04). قديمة ومش مصدر الحملة",
    "en": "Appeared on circulated lists reported by a newspaper (2023-11-04). Older, not the campaign source",
    "kind": "press",
    "publishedAt": "2023-11-04",
    "tone": "unknown"
  },
  "israeli-registered-subsidiary": {
    "ar": "للشركة شركة مسجلة أو مصانع قائمة في إسرائيل (فرع إسرائيلي)",
    "en": "Company has a registered subsidiary or active plants in Israel",
    "kind": "boycott",
    "tone": "boycott"
  },
  "rafeeq-verified-family-policy": {
    "ar": "علامة تابعة لمجموعة مقاطعة، سلسلة ملكيتها متحققة",
    "en": "Brand of a boycotted group, ownership chain verified",
    "kind": "boycott",
    "tone": "boycott"
  }
}
