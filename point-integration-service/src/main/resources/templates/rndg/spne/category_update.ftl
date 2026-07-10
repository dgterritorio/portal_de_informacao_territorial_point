<#-- RNDG SPNE: category-level update (formal plain text) -->
<#assign isEn = (locale == "en")>
<#if isEn>
Automated notification — RNDG Catalog Alert «${alertName}»

New records or updates were detected in the "${categoryLabel}" category of the RNDG catalog.

Browse the SNIG catalog: ${catalogUrl}

This notification was generated automatically by the PoInT platform.
<#else>
Notificação automática — Alerta de catálogo RNDG «${alertName}»

Foram detetados novos registos ou atualizações na categoria "${categoryLabel}" do catálogo RNDG.

Aceder ao catálogo SNIG: ${catalogUrl}

Esta notificação foi gerada automaticamente pela plataforma PoInT.
</#if>

