<#-- OTP verification SMS body (prepended with "PoInT: " by SmsNotificationProvider).
     Accented characters intentionally omitted: SMS uses 7-bit GSM encoding;
     diacritics (ã, ç, etc.) fall back to UCS-2 and halve the 160-char limit.
     Variables: code (6-digit string), expiryMinutes (int), locale (pt|en) -->
<#assign isEn = (locale == "en")>
<#if isEn>
Your verification code is ${code}. Valid for ${expiryMinutes} minutes. Do not share it.
<#else>
O seu codigo de verificacao e ${code}. Valido por ${expiryMinutes} minutos. Nao partilhe.
</#if>
