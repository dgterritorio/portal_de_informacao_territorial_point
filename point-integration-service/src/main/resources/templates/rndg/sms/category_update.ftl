<#-- RNDG SMS: category-level update (≤160 chars, plain text) -->
<#assign isEn = (locale == "en")>
<#if isEn>
RNDG [${alertName}]: updates in category "${categoryLabel}". ${catalogUrl}
<#else>
RNDG [${alertName}]: atualizações na categoria "${categoryLabel}". ${catalogUrl}
</#if>

