//youtube's csp requires trusted types, but its bot checks eval plain strings, which only works on cobalt since it doesn't enforce them

if (window.trustedTypes && !trustedTypes.defaultPolicy) {
    trustedTypes.createPolicy('default', {
        createHTML: (value) => value,
        createScript: (value) => value,
        createScriptURL: (value) => value
    })
}
