<#import "template.ftl" as layout>
<@layout.registrationLayout displayMessage=true; section>
    <#if section = "form">
        <h1 id="kc-page-title">${msg("errorTitle")!"Erro de Autenticação"}</h1>
        
        <#if message?has_content && message.summary?has_content>
            <p class="instruction">${kcSanitize(message.summary)?no_esc}</p>
        <#else>
            <p class="instruction">${msg("errorUnknown")!"Ocorreu um erro durante o processo de autenticação. Por favor, tente novamente."}</p>
        </#if>
        
        <div id="kc-error-section">
            <#if client?? && client.name?has_content>
                <p class="kc-error-client">${msg("client")}: ${client.name}</p>
            </#if>
            
            <#if requiredAction?has_content>
                <p class="kc-required-action">${msg("requiredAction")}: ${requiredAction}</p>
            </#if>
        </div>
        
        <div id="kc-error-buttons" class="${properties.kcFormGroupClass!}">
            <a href="${url.loginUrl}" class="${properties.kcButtonClass!} ${properties.kcButtonPrimaryClass!}">
                ${msg("backToLogin")}
            </a>
        </div>
    </#if>
</@layout.registrationLayout>
