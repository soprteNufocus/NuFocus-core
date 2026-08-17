/**
 * @NApiVersion 2.x
 * @NModuleScope Public
 */

define(['N/runtime','N/log'],

  function(runtime,log) {

    /* Standard Modules */
    //var runtime = N.runtime;
    //var log = N.log;

    /* Global Variables */
    var languageList = {
      'en': 1,
      'es': 2
    }

    var DataContainer = [
      ['message_001', "Unexpected error, check the console.", "Error inesperado, verifique la consola."],
      ['message_002', "The number has been used by another cheque.", "El numero ha sido utilizado por otro cheque."]
    ]

    function LanguageManager() {

      var language = runtime.getCurrentUser().getPreference('language').substring(0, 2);

      var position = 1;
      if (languageList[language]) {
        position = languageList[language];
      }

      var data = {};

      DataContainer.forEach(function(line) {
        data[line[0]] = line[position];
      });
      this.data = data;

    }

    LanguageManager.prototype.get = function(id) {
      return this.data[id];
    }

    return new LanguageManager()
  });
