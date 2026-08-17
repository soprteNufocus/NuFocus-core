/**
 * @NApiVersion 2.1
 */
define(['N', 'require'],

  function (N, require) {

    const { runtime, log } = N;

    const languages = {
      'en': 1,
      'es': 2,
      'sp': 2
    }

    class Translation {

      constructor(packageName) {

        let packageTransale = {};

        let dataWithoutFormat = null;

        require([`./Package/NF_Library_${packageName}.Translate.js`], (content) => { dataWithoutFormat = content });

        let currentLanguage = runtime.getCurrentUser().getPreference('language').substring(0, 2);

        let columnLanguage = languages[currentLanguage] ? languages[currentLanguage] : 1;


        dataWithoutFormat.forEach(line => {
          let key = line[0];
          let label = line[columnLanguage];
          packageTransale[key] = label;
        });
        this.package = packageTransale;

      }

      get(key) {
        return this.package[key];
      }
    }

    return Translation;

  });
