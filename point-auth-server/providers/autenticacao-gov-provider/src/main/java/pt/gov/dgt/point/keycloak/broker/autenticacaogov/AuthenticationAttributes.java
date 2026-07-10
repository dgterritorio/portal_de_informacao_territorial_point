package pt.gov.dgt.point.keycloak.broker.autenticacaogov;

/**
 * Autenticação.Gov API attribute URIs.
 * <p>
 * These constants represent the attribute names as returned by the Autenticação.Gov Attribute Manager API.
 * The API returns attributes as an array: [{"name":"...","value":"...","state":"Available|Pending|NotAvailable"}]
 * <p>
 * Note: {@link #FIRST_NAME} corresponds to "NomeProprio" (full given name), not a Western "first name" concept.
 * Use {@link UserAttributes} for the internal Keycloak attribute names these are mapped to.
 */
public class AuthenticationAttributes {

  public static final String FIRST_NAME = "http://interop.gov.pt/MDC/Cidadao/NomeProprio";
  public static final String LAST_NAME = "http://interop.gov.pt/MDC/Cidadao/NomeApelido";
  public static final String EMAIL = "http://interop.gov.pt/MDC/Cidadao/CorreioElectronico";
  public static final String NIC = "http://interop.gov.pt/MDC/Cidadao/NIC";
  public static final String MOBILE_PHONE = "http://interop.gov.pt/DadosCC/Cidadao/NumeroTelefoneMovel";

}


