const { parseRichHtmlContent, hasRichContent } = require('../../utils/rich-html');

Component({
  options: {
    styleIsolation: 'apply-shared',
  },

  properties: {
    html: {
      type: String,
      value: '',
    },
  },

  observers: {
    html(value) {
      this.applyHtml(value);
    },
  },

  lifetimes: {
    attached() {
      this.applyHtml(this.properties.html);
    },
  },

  methods: {
    applyHtml(value) {
      const { segments } = parseRichHtmlContent(value || '');
      this.setData({
        segments,
        hasContent: hasRichContent(segments),
      });
    },
  },
});
