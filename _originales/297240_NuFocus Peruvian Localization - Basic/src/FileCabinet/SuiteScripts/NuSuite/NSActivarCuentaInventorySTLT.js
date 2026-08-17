/**
 * Module Description
 * 
 * Version    Date            Author           Remarks
 * 1.00       19 Aug 2019     Soledad G.
 * File : NSActivarCuentaInventorySTLT.js
 */
var objContext = nlapiGetContext();
// Titulo del Suitelet
var namereport = "NS Update Account Inventory";
var NS_script = "NS Update Account Inventory";
/**
 * @param {nlobjRequest} request Request object
 * @param {nlobjResponse} response Response object
 * @returns {Void} Any output is written via response object
 */
function suitelet_main(request, response){
	//Create the form that will be used by the POST and GET requests
	var form = nlapiCreateForm('NS Update Account Inventory');
		
	 //GET - Show a list of transactions from the search results so the user can select the ones to be deleted
	 if (request.getMethod() == 'GET' )
	 {
		 
	  // Filtros de la transaccion
	  var filters = new Array();
	  filters[0] = new nlobjSearchFilter('custrecord_ns_inv_done', null, 'is', 'F');  
	  filters[1] = new nlobjSearchFilter('custrecord_ns_inv', null, 'is', 'T'); 
		  
      // Run an existing transaction search
	  var results = nlapiSearchRecord('customrecord_ns_up_coa_sum_inv', 'customsearch_ns_account_search',filters);
	 
	  // Create a sublist to show the search results
	  var sublist = form.addSubList('custpage_transaction_list', 'list','Transactions');
	 
	  // Create an array to store the transactions from the search results
	  var transactionArray = new Array();
	 
	  if (results!=null)
	  {
	   // Add a checkbox column to the sublist to select the transactions that will be deleted.
	   sublist.addField('custpage_select','checkbox', 'Seleccionar'); 
	 
	   // Add hidden columns for the Internal ID and for the Record type.
	   // These fields are necessary for the nlapiDeleteRecord function.
	   sublist.addField('custpage_internalid','text', 'Internal ID').setDisplayType('hidden');
	   sublist.addField('custpage_recordtype','text', 'Record Type').setDisplayType('hidden');
	 
	   // Add a column for the Internal ID link
	   sublist.addField('custpage_internalidlink','text', 'Internal ID');
	 
	   // Get the the search result columns
	   var columns = results[0].getAllColumns();
	   nlapiLogExecution('ERROR', 'Error', 'Columnas: '+ columns.length);
	   
	   // Add the search columns to the sublist
	   for(var i=0; i< columns.length; i++)
	   {
	    sublist.addField(columns[i].getName() ,'text', columns[i].getName() ); 
	   }
	 
	   // For each search results row, create a transaction object and attach it to the transactionArray
	   for(var i=0; (i< results.length && i <= 300); i++)
	   {
	    var transaction = new Object();
	 
	    // Set the Delete column to False
	    transaction['custpage_select'] = 'F';
	    // Set the hidden internal ID field
	    transaction['custpage_internalid'] = results[i].getId();
	    // Set the hidden record type field
	    //transaction['custpage_recordtype'] = results[i].getRecordType();
	    transaction['custpage_recordtype'] = 'account';
	    // Create a link so users can navigate from the list of transactions to a specific transaction
	    var url = nlapiResolveURL('RECORD', results[i].getRecordType() ,results[i].getId(), null);
	    internalIdLink = " " + results[i].getId() +" ";
	 
	    // Set the link
	    transaction['custpage_internalidlink'] =  results[i].getValue(columns[0].getName());
	 
	    // Copy the row values to the transaction object
	    for(var j=0; j< columns.length ; j++)
	    {
	     //transaction[columns[j].getName()] = results[i].getValue(columns[j].getName());
	    	if (j==0)
    		{ transaction[columns[j].getName()] = results[i].getText(columns[j].getName());  }
	    	else
    		{ transaction[columns[j].getName()] = results[i].getValue(columns[j].getName()); }
	    }
	 
	    // Attach the transaction object to the transaction array
	    transactionArray[i] = transaction;
	   }
	  }
	 
	  // Initiate the sublist with the transactionArray
	  sublist.setLineItemValues(transactionArray);

	  sublist.addMarkAllButtons(); 
	  form.addSubmitButton('Submit' );

	 // form.setScript('customscript_ns_up_account_inv');
	  response.writePage( form );
	 }
	 //POST - Delete the selected transactions and show a confirmation message
	 else
	 {
	  // Check how many lines in the sublist
	  var count = request.getLineItemCount('custpage_transaction_list');
	 
	  // This variable will keep track of how many records are deleted.
	  var num = 0;
	 	  
	  //for each line in the sublist
	  for(var i=1; i< count+1; i++)
	  {
	   //get the value of the Delete checkbox
	   var selectTransaction = request.getLineItemValue('custpage_transaction_list', 'custpage_select', i);
	 
	   // If it's checked, delete the transaction
	   if(selectTransaction == 'T')
	   {
	    // Get the transaction internal ID
	    var internalId = request.getLineItemValue('custpage_transaction_list', 'custpage_internalidlink', i);
	    var internalIdTrans = request.getLineItemValue('custpage_transaction_list', 'custpage_internalid', i);
	    
	    // Get the transaction type
	    var recordType = request.getLineItemValue('custpage_transaction_list', 'custpage_recordtype', i);
	    
	    nlapiLogExecution('ERROR', 'Error', 'Registro: '+  internalId +', '+recordType + ',' + internalIdTrans);
		    try
		    {
		    		 // Update 
	    			nlapiSubmitField('account', internalId,'inventory', 'T');
	    			nlapiSubmitField('customrecord_ns_up_coa_sum_inv', internalIdTrans,'custrecord_ns_inv_done', 'T');
	    			num++;
		    	
		    }
		    // Errors will be logged in the Execution Log
		    catch(ex)
		    {
		     nlapiLogExecution('ERROR', 'Error', 'Transaction ID '+ internalId +': '+ ex);
		    }
	   }
	 
	  }
	  // Show how many records were deleted.
	  form.addField("custpage_transaction_total", "text").setDisplayType('inline').setDefaultValue(num + " account updated");
	 
	  response.writePage( form );
	 }
	
}