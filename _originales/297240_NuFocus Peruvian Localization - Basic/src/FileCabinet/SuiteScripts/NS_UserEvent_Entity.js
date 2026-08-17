/**
 *@NApiVersion 2.1
 *@NScriptType UserEventScript
 */
define([
  'N',
  './NS.Automatizacion.Entidades/NS_Library_Uret.Entity.js'
],
  function (
    N,
    EntityUserEvent
  ) {


    function beforeLoad(scriptContext) {
      var search = N.search;
      var log = N.log;
      var currentRecord = scriptContext.newRecord;
      var subsidiary = currentRecord.getValue('subsidiary')
      log.error('subsidiary',subsidiary)
      var isPeru = isSubsidiaryPeru(search,subsidiary,log);
      if(isPeru){
        EntityUserEvent.manageForm(scriptContext);
      }
    }

    function isSubsidiaryPeru(search, idSubsi,log) {
      if (idSubsi != '' && idSubsi != null){
        var searchSubsidiary = search.create({
            type: 'subsidiary',
            columns: ['country'],
            filters: ['internalid', "is", idSubsi]
        });
        var result = searchSubsidiary.run().getRange(0,1)
        log.error('country',result[0].getValue('country'))
        if(result[0].getValue('country')== 'PE'){
          return true
        }else{
          return false
        }
      }else{
        return true
      }
       
    }

    return { beforeLoad };
  });