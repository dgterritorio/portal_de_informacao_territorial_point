<#-- RNDG In-App: per-record update (Markdown) -->
<#assign isEn = (locale == "en")>
<#if isEn>
Your alert «${alertName}» matched an update in the RNDG catalog.

Title: ${title}<#if orgName?has_content>
Organisation: ${orgName}</#if>
Change date: ${changeDate}
<#if snigUrl?has_content>
[View record in SNIG ↗](${snigUrl})</#if>

<#if mapUrl?has_content>
[View on Map →](${mapUrl})</#if>
<#else>
Detetámos uma atualização da entrada «${alertName}».

Data de alteração: ${changeDate}.
<#if snigUrl?has_content>
[Consulte as alterações no portal SNIG ↗](${snigUrl})</#if>

<#if mapUrl?has_content>
[Visualize no Mapa →](${mapUrl})</#if>
</#if>

