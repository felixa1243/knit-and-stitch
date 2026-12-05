import postcssPrefixSelector from 'postcss-prefix-selector';
import siteConfig from './site.config.js';
export default {
    plugins: [
        postcssPrefixSelector({
            prefix: `html.${siteConfig.theme}`,
        })
    ]
}
