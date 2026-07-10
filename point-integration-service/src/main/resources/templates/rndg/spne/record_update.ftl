<#-- RNDG SPNE: per-record update (formal plain text) -->
<#assign isEn = (locale == "en")>
<#if isEn>
Automated notification — RNDG Catalog Alert «${alertName}»

An entry in the RNDG catalog has been updated.

Title: ${title}
<#if orgName?has_content>Organisation: ${orgName}
</#if>Change date: ${changeDate}
<#if snigUrl?has_content>Record URL: ${snigUrl}
</#if>

This notification was generated automatically by the PoInT platform.
<#else>
Notificação automática — Alerta de catálogo RNDG «${alertName}»

Foi detetada uma atualização no catálogo RNDG.

Título: ${title}
<#if orgName?has_content>Organização: ${orgName}
</#if>Data de alteração: ${changeDate}
<#if snigUrl?has_content>URL do registo: ${snigUrl}
</#if>

Esta notificação foi gerada automaticamente pela plataforma PoInT.
</#if>

