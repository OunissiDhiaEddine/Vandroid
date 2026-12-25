package io.github.ounissidhiaeddine.vandroid

import android.os.Build
import androidx.webkit.UserAgentMetadata
import java.util.Calendar

/*
leanback only lets you in with a user agent from one of the tv/console apps
those usually run on cobalt, so vandroid presents itself as a cobalt build, in the format cobalt generates:
https://github.com/youtube/cobalt/blob/main/cobalt/browser/user_agent/user_agent_platform_info.cc

the device section is where vandroid actually identifies itself (brand, model, and the package name in the aux field)
cobalt 27 is chromium based like the webview, and its client hints are set to what cobalt reports
*/
object UserAgent {
    private const val COBALT = "27.lts.3" //from the android tv app
    private const val BRAND = "Vandroid"

    private val is64Bit = Build.SUPPORTED_64_BIT_ABIS.isNotEmpty()
    private val isArm = Build.SUPPORTED_ABIS[0].startsWith("arm")
    private val chipset = if (isArm) (if (is64Bit) "arm64" else "arm") else (if (is64Bit) "x8664" else "x86")
    private val machine = if (isArm) (if (is64Bit) "aarch64" else "armv7l") else (if (is64Bit) "x86_64" else "i686")

    val string = "Mozilla/5.0 (X11; Linux $machine) Cobalt/$COBALT.1040976-gold (unlike Gecko) v8/13.8.258.54-jit gles Starboard/18, " +
        "${BRAND}_DESKTOP_${chipset}_${Calendar.getInstance().get(Calendar.YEAR)}/${BuildConfig.VERSION_NAME} ($BRAND, Android) " +
        "${BuildConfig.APPLICATION_ID}/${BuildConfig.VERSION_NAME}"

    val metadata = UserAgentMetadata.Builder()
        .setBrandVersionList(listOf(
            UserAgentMetadata.BrandVersion.Builder().setBrand(BRAND).setMajorVersion("27").setFullVersion(COBALT).build()
        ))
        .setFullVersion(COBALT)
        .setPlatform("Starboard")
        .setPlatformVersion("")
        .setArchitecture(if (isArm) "arm" else "x86")
        .setBitness(if (is64Bit) 64 else 32)
        .setModel("")
        .setMobile(false)
        .setWow64(false)
        .build()
}
