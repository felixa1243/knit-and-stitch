import postcssPrefixSelector from 'postcss-prefix-selector';
export default {
    plugins: [
        postcssPrefixSelector({
            prefix: 'html.theme-b',
        })
    ]
}