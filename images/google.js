import * as React from "react"
import Svg, { G, Path, Defs, ClipPath } from "react-native-svg"

function Google(props) {
    return (
        <Svg
            width={28}
            height={28}
            viewBox="0 0 28 28"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            {...props}
        >
            <G clipPath="url(#prefix__clip0)">
                <Path
                    d="M27.727 14.322c0-.951-.077-1.908-.242-2.844H14.28v5.39h7.562a6.48 6.48 0 01-2.798 4.255v3.498h4.511c2.65-2.438 4.172-6.04 4.172-10.298z"
                    fill="#4285F4"
                />
                <Path
                    d="M14.28 28.001c3.776 0 6.96-1.24 9.28-3.38l-4.511-3.498c-1.255.854-2.876 1.338-4.764 1.338-3.652 0-6.75-2.464-7.86-5.777H1.769v3.606A14.002 14.002 0 0014.28 28z"
                    fill="#34A853"
                />
                <Path
                    d="M6.42 16.684a8.386 8.386 0 010-5.36V7.716H1.77a14.012 14.012 0 000 12.573l4.65-3.606z"
                    fill="#FBBC04"
                />
                <Path
                    d="M14.28 5.541a7.608 7.608 0 015.37 2.1l3.998-3.998A13.455 13.455 0 0014.28.001 13.997 13.997 0 001.77 7.717l4.65 3.606c1.106-3.318 4.208-5.782 7.86-5.782z"
                    fill="#EA4335"
                />
            </G>
            <Defs>
                <ClipPath id="prefix__clip0">
                    <Path fill="#fff" d="M0 0h28v28H0z" />
                </ClipPath>
            </Defs>
        </Svg>
    )
}

export default Google
