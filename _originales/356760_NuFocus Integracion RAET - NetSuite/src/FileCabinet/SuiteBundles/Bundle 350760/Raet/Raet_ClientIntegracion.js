/**
 *@NApiVersion 2.x
 *@NScriptType ClientScript
 */
define(['N/runtime', 'N/currentRecord', 'N/record', 'N/search', 'N/ui/dialog'],

  function(runtime, currentRecord, record, search, dialog) {

    var mode = "";
    var userObj = runtime.getCurrentUser();
    var language = userObj.getPreference({
      name: "LANGUAGE"
    });
    var language = language.substring(0, 2);
    var objRecord = '';
    var featureSubs = runtime.isFeatureInEffect({
      feature: "SUBSIDIARIES"
    });

    var subsidiary = '';
    var period = '';

    function pageInit(context) {
      objRecord = context.currentRecord;
    }

    function saveRecord(context) {
      try {
        var objRecord = context.currentRecord;
        subsidiary = objRecord.getValue({
          fieldId: 'custpage_subsidiary'
        });
        period = objRecord.getValue({
          fieldId: 'custpage_field_acc_period'
        });

        if (subsidiary == '' || subsidiary == null || period == '' || period == null) {
          if (language == 'es') {
            alert("Ingrese los campos Subsidiaria y Periodo Contable.");
          } else {
            alert("Enter Subsidiary and Accounting Period fields.");
          }
          return false;
        }

        return true;

      } catch (e) {
        alert('NS - Error - saveRecord ' + e);
      }
    }

    function cancelarCreacionJournals() {
      try {
        var nData = objRecord.getValue({
          fieldId: 'custpage_field_number'
        });
        var dataID = nData.split('-');
        for (var i = 1; i < dataID.length; i++) {
          record.submitFields({
            type: 'customrecord_raet_data',
            id: dataID[i],
            values: {
              custrecord_raet_state: 3
            },
            options: {
              enableSourcing: false,
              ignoreMandatoryFields: true
            }
          });
        }

        var url = window.location.href; //Obtención de URL de la pagina
        var params = url.split('&'); //separacion de URL y parametros
        window.location.href = params[0] + '&' + params[1]; //'https://5091977.app.netsuite.com/app/site/hosting/scriptlet.nl?script=209&deploy=1'
      } catch (e) {
        log.error('NS - Error - cancelarCreacionJournals', e);
      }
    }

    function returnHome() {
      try {
        var url = window.location.href; //Obtención de URL de la pagina
        var params = url.split('&'); //separacion de URL y parametros
        window.location.href = params[0] + '&' + params[1]; //'https://5091977.app.netsuite.com/app/site/hosting/scriptlet.nl?script=209&deploy=1'
      } catch (e) {
        log.error('NS - Error - cancelarAnulacionReg', e);
      }
    }

    function actualizarPagina() {
      try {
        var url = window.location.href; //Obtención de URL de la pagina
        window.location.href = url;
      } catch (e) {
        log.error('NS - Error - actualizarPagina', e);
      }
    }

    return {
      pageInit: pageInit,
      saveRecord: saveRecord,
      returnHome: returnHome,
      actualizarPagina: actualizarPagina
    }


  });
