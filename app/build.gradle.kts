import java.util.Properties
import javax.inject.Inject
import org.gradle.process.ExecOperations

plugins {
    id("com.android.application") version "9.5.3"
}

val appVersion = "1.0.1"

//release builds are signed with the key described in keystore.properties, which isn't part of the repo
val keystore = Properties().apply {
    val file = rootProject.file("keystore.properties")
    if (file.exists()) file.inputStream().use(::load)
}

android {
    namespace = "io.github.ounissidhiaeddine.vandroid"
    compileSdk = 36

    defaultConfig {
        applicationId = namespace
        minSdk = 26
        targetSdk = 36
        versionName = appVersion
        versionCode = appVersion.split(".").fold(0) { code, part -> code * 100 + part.toInt() }
    }

    buildFeatures {
        buildConfig = true
    }

    signingConfigs {
        if (!keystore.isEmpty) create("release") {
            storeFile = rootProject.file(keystore.getProperty("storeFile"))
            storePassword = keystore.getProperty("storePassword")
            keyAlias = keystore.getProperty("keyAlias")
            keyPassword = keystore.getProperty("keyPassword")
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
            signingConfig = signingConfigs.findByName("release")
        }
    }

    dependenciesInfo {
        includeInApk = false
    }

    packaging {
        resources.excludes += listOf("META-INF/**", "kotlin/**", "DebugProbesKt.bin")
    }
}

dependencies {
    implementation("androidx.webkit:webkit:1.18.0")
}

//bundles web/ into the script that gets injected into the page
abstract class BundleWeb @Inject constructor(private val exec: ExecOperations) : DefaultTask() {
    @get:Internal
    abstract val web: DirectoryProperty

    @get:InputFiles
    @get:PathSensitive(PathSensitivity.RELATIVE)
    abstract val sources: ConfigurableFileCollection

    @get:Input
    abstract val version: Property<String>

    @get:OutputDirectory
    abstract val output: DirectoryProperty

    @TaskAction
    fun bundle() {
        fun run(vararg command: String) = exec.exec {
            workingDir(web)
            commandLine(*command)
        }

        if (!web.dir("node_modules/esbuild").get().asFile.exists()) run("npm", "ci")
        run("node", "build.mjs", output.file("vandroid.js").get().asFile.path, version.get())
    }
}

val bundleWeb = tasks.register<BundleWeb>("bundleWeb") {
    val dir = rootProject.layout.projectDirectory.dir("web")
    web = dir
    sources.from(dir.dir("src"), dir.dir("locale"), dir.dir("assets"), dir.file("build.mjs"), dir.file("package-lock.json"))
    version = appVersion
}

androidComponents.onVariants { variant ->
    variant.sources.assets?.addGeneratedSourceDirectory(bundleWeb, BundleWeb::output)
}
