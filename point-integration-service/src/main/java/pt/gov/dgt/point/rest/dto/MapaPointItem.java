package pt.gov.dgt.point.rest.dto;

import java.util.List;

public record MapaPointItem(
    String id,
    String title,
    String description,
    String wmsUrl,
    String externalUrl,
    List<String> topicCats,
    double[] bbox
) {}
