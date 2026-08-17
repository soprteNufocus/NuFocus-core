/**
 *@NApiVersion 2.x
 *@NScriptType ClientScript
 */
 define(['N/runtime', 'N/record', 'N/search', 'N/format'],

 function(runtime, record, search, format) {

   var objRecord = '';

   function pageInit(context) {
     objRecord = context.currentRecord;
   }

   function cancelarFiltros() {
     try {
       var url = window.location.href; //Obtención de URL de la pagina
       var params = url.split('&'); //separacion de URL y parametros
       window.location.href = params[0] + '&' + params[1]; //'https://5091977.app.netsuite.com/app/site/hosting/scriptlet.nl?script=209&deploy=1'
     } catch (e) {
       log.error('NS - Error - cancelarFiltros', e);
     }
   }

   return {
     pageInit: pageInit,
     cancelarFiltros: cancelarFiltros
   };
 });
