package pt.gov.dgt.point.keycloak.broker.autenticacaogov;

/**
 * Internal Keycloak user attribute names.
 * <p>
 * These constants represent the attribute names used when storing user data in Keycloak.
 * They are mapped from the Autenticação.Gov API attributes defined in {@link AuthenticationAttributes}.
 */
public class UserAttributes {

  public static final String FIRST_NAME = "nomeProprio";
  public static final String LAST_NAME = "nomeApelido";
  public static final String EMAIL = "email";
  public static final String NIC_ENC = "nicCifrado";
  public static final String MOBILE_PHONE = "telefoneMovel";

}
