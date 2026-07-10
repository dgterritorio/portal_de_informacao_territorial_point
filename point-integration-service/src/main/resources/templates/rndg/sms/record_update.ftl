<#-- RNDG SMS: per-record update (≤160 chars, plain text) -->
<#assign isEn = (locale == "en")>
<#if isEn>
RNDG update [${alertName}]: ${title} (${changeDate})<#if snigUrl?has_content> ${snigUrl}</#if>
<#else>
RNDG atualização [${alertName}]: ${title} (${changeDate})<#if snigUrl?has_content> ${snigUrl}</#if>
</#if>

