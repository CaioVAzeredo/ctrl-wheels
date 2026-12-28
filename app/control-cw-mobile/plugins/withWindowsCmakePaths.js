const { withSettingsGradle } = require('expo/config-plugins');

const marcador = '// CTRL Wheels: caminhos nativos no Windows';

module.exports = function withWindowsCmakePaths(config) {
  return withSettingsGradle(config, (configuracao) => {
    const gradle = configuracao.modResults;
    if (gradle.language !== 'groovy' || gradle.contents.includes(marcador)) return configuracao;

    gradle.contents += `
${marcador}
if (System.getProperty('os.name').startsWith('Windows')) {
    gradle.beforeProject { project ->
        ['com.android.application', 'com.android.library'].each { pluginId ->
            project.pluginManager.withPlugin(pluginId) {
                project.extensions.getByName('androidComponents').finalizeDsl({ android ->
                    if (pluginId == 'com.android.application' || android.externalNativeBuild.cmake.path != null) {
                        def moduloApp = pluginId == 'com.android.application'
                        android.externalNativeBuild.cmake.buildStagingDirectory =
                            moduloApp
                                ? new File(System.getProperty('java.io.tmpdir'), 'cw' + Integer.toHexString(project.projectDir.absolutePath.hashCode()))
                                : project.rootProject.file('../.expo/cxx/' + project.name)
                        android.defaultConfig.externalNativeBuild.cmake.arguments.add(moduloApp
                            ? '-DCMAKE_OBJECT_PATH_MAX=250'
                            : '-DCMAKE_OBJECT_PATH_MAX=240')
                    }
                } as org.gradle.api.Action)
            }
        }
    }
}
`;
    return configuracao;
  });
};
