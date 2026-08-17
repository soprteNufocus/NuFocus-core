/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 * @NModuleScope Public
 */


define([

],

  function (

  ) {
    function pageInit(scriptContext) {
    }

    function back(path) {
      window.location.href = path;
    }

    return {
      back,
      pageInit
    };

  });
