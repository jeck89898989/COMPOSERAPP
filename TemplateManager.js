class TemplateManager {
    constructor() {
        this.templateCache = new Map();
    }

    async loadTemplate(templateName) {
        if (this.templateCache.has(templateName)) {
            return this.templateCache.get(templateName);
        }

        try {
            const response = await fetch(`${templateName}-template.html`);
            if (!response.ok) {
                throw new Error(`Failed to load template: ${templateName}`);
            }
            const html = await response.text();
            this.templateCache.set(templateName, html);
            return html;
        } catch (error) {
            console.error('Template loading error:', error);
            return '<p>Error loading template</p>';
        }
    }

    async renderTemplate(templateName, containerId) {
        const html = await this.loadTemplate(templateName);
        const container = document.getElementById(containerId);
        if (container) {
            container.innerHTML = html;
        }
    }
}

window.TemplateManager = TemplateManager;

