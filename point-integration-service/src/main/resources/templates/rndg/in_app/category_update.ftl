<#-- RNDG In-App: category-level update (Markdown) -->
<#assign isEn = (locale == "en")>
<#if isEn>
Your alert «${alertName}» detected updates in the "${categoryLabel}" category of the RNDG catalog.

[Browse the catalog](${catalogUrl})
<#else>
Detetámos uma atualização da categoria «${alertName}».

[Consulte o catálogo para obter mais informação.](${catalogUrl})
</#if>

