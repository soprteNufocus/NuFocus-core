/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define([
  'N',
  '../NF_Library_AutomaticSetTransaction'
],

  (
    N,
    automaticSetModule
  ) => {

    function beforeSubmit(context) {

      if (context.type == 'delete') return;
      automaticSetModule.execute_Before(context.newRecord, context.type);

    }

    return {
      beforeSubmit
    }

  });
