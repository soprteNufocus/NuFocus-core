/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 * @NModuleScope Public
 */

/*
  10/09/2022 (Richard Galvez)
  -< Add the "CheckReport" Action, it check if a report has its enabled flow.
*/

define([
  './NS_Library_Main.Api.js',
  'N/log'
],

  function (
    MigoAPI,
    log
  ) {

    function onRequest(scriptContext) {

      MigoServices = MigoAPI.open();

      log.debug('MigoAPI', MigoServices.verRuc('20603274742'));

      log.debug('MigoAPI', MigoServices.tipoCambio());

      log.debug('MigoAPI', MigoServices.verDNI('74918156'));

      log.debug('MigoAPI', MigoServices.esBuenContribuyente('10749181562'));

      log.debug('MigoAPI', MigoServices.esAgentePercepcion('10749181562'));

      log.debug('MigoAPI', MigoServices.esAgenteRetencion('10749181562'));

      MigoServices = MigoAPI.open('v2');

      log.debug('MigoAPI', MigoServices.tipoCambioSunat());

      log.debug('MigoAPI', MigoServices.tipoCambioSbs());

    }

    return {
      onRequest: onRequest
    };

  });
