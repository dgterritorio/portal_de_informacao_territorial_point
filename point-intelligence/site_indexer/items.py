import scrapy

class PageItem(scrapy.Item):
    url          = scrapy.Field()
    title        = scrapy.Field()
    text_content = scrapy.Field()
    is_external  = scrapy.Field()
    metadata     = scrapy.Field()
