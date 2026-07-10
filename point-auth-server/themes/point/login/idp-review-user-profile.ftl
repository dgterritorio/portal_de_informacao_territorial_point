<#import "template.ftl" as layout>
<@layout.registrationLayout displayMessage=true displayRequiredFields=true; section>
    <#if section = "form">
        <h1 id="kc-page-title">${msg("loginProfileTitle")!"Completar Perfil"}</h1>
        <p class="instruction">${msg("loginProfileInstruction")!"Alguns dados do seu perfil não puderam ser obtidos automaticamente. Por favor, preencha os campos em falta."}</p>

        <form id="kc-idp-review-profile-form" class="${properties.kcFormClass!}" action="${url.loginAction}" method="post">

            <#if profile?? && profile.attributes??>
                <#list profile.attributes as attribute>
                    <div class="${properties.kcFormGroupClass!}">
                        <label for="${attribute.name}"
                               class="${properties.kcLabelClass!}">
                            ${advancedMsg(attribute.displayName!'')!''}
                            <#if attribute.required><span class="required"> *</span></#if>
                        </label>
                        <input type="text"
                               id="${attribute.name}"
                               name="${attribute.name}"
                               value="${(attribute.value!'')}"
                               class="${properties.kcInputClass!}"
                               <#if attribute.required>required</#if>
                               <#if attribute.readOnly>disabled</#if>
                        />
                        <#if attribute.errors?has_content>
                            <#list attribute.errors as error>
                                <span class="${properties.kcInputErrorMessageClass!}">${kcSanitize(advancedMsg(error.message)?has_content?then(advancedMsg(error.message), error.message))?no_esc}</span>
                            </#list>
                        </#if>
                    </div>
                </#list>
            <#else>
                <#-- Fallback: render individual fields if profile attributes are not available -->
                <div class="${properties.kcFormGroupClass!}">
                    <label for="firstName" class="${properties.kcLabelClass!}">${msg("firstName")}</label>
                    <input type="text" id="firstName" name="firstName"
                           value="${(user.firstName!'')}"
                           class="${properties.kcInputClass!}" />
                </div>

                <div class="${properties.kcFormGroupClass!}">
                    <label for="lastName" class="${properties.kcLabelClass!}">${msg("lastName")}</label>
                    <input type="text" id="lastName" name="lastName"
                           value="${(user.lastName!'')}"
                           class="${properties.kcInputClass!}" />
                </div>

                <div class="${properties.kcFormGroupClass!}">
                    <label for="email" class="${properties.kcLabelClass!}">${msg("email")}</label>
                    <input type="text" id="email" name="email"
                           value="${(user.email!'')}"
                           class="${properties.kcInputClass!}" />
                </div>
            </#if>

            <div class="${properties.kcFormGroupClass!}">
                <div id="kc-form-buttons" class="${properties.kcFormButtonsClass!}">
                  <input id="kc-login" tabindex="4" class="${properties.kcButtonClass!} ${properties.kcButtonPrimaryClass!} ${properties.kcButtonBlockClass!} ${properties.kcButtonLargeClass!}"
                           type="submit"
                           value="${msg("doSubmit")}" />
                </div>
            </div>
        </form>
    </#if>
</@layout.registrationLayout>
