<#import "template.ftl" as layout>
<@layout.registrationLayout displayMessage=!messagesPerField.existsError('otp'); section>

    <#if section = "form">
        <h1 id="kc-page-title">${msg("loginOtpTitle")}</h1>
        <p class="instruction">${msg("loginOtpSubtitle")}</p>

        <form id="kc-otp-login-form" class="${properties.kcFormClass!}" action="${url.loginAction}" method="post">

            <#if otpLogin.userLabel?has_content>
                <div class="${properties.kcFormGroupClass!}">
                    <label for="selectedCredentialId" class="${properties.kcLabelClass!}">${msg("loginOtpDevice")}</label>
                    <select tabindex="1" id="selectedCredentialId" class="${properties.kcInputClass!}" name="selectedCredentialId">
                        <#list otpLogin.credentials as credential>
                            <option value="${credential.id}" <#if credential.id == otpLogin.selectedCredentialId>selected</#if>>${credential.userLabel}</option>
                        </#list>
                    </select>
                </div>
            </#if>

            <div class="${properties.kcFormGroupClass!}">
                <label for="otp" class="${properties.kcLabelClass!}">${msg("loginOtpCode")}</label>
                <input tabindex="2" id="otp" class="${properties.kcInputClass!}" name="otp" type="text" autocomplete="one-time-code"
                       autofocus inputmode="numeric" pattern="[0-9]*" maxlength="12"
                       aria-invalid="<#if messagesPerField.existsError('otp')>true</#if>" />
                <#if messagesPerField.existsError('otp')>
                    <span id="input-error-otp" class="${properties.kcInputErrorMessageClass!}" aria-live="polite">
                        ${kcSanitize(messagesPerField.getFirstError('otp'))?no_esc}
                    </span>
                </#if>
            </div>

            <div id="kc-form-buttons" class="${properties.kcFormGroupClass!}">
                <input tabindex="3" class="${properties.kcButtonClass!} ${properties.kcButtonPrimaryClass!} ${properties.kcButtonBlockClass!} ${properties.kcButtonLargeClass!}" name="login" type="submit" value="${msg("doLogIn")}" />
            </div>

        </form>
    </#if>

</@layout.registrationLayout>
